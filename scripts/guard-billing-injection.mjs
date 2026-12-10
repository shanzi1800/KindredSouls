#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════
// 🛡️ E166.3 · 防漏注入硬拦截（主公军令 2026-12-10；E166.2 血训的机器化闭环）
//
//   事故（E166.2）：companion/ 搬家时漏注入 12 个 import 绑定 ⇒ 运行时静默 undefined ⇒ 产线 500 约 5 分钟。
//   2784 项源码文本断言全绿也拦不住：漏注入不产生语法错误，只在运行时才暴露。
//   本闸门用 Babel 作用域分析做三件事（任一不过 ⇒ 非零退出）：
//     ① 自由标识符全扫：billing/、companion/ 全部模块及 server.js 中，每个被引用的标识符必须有可见绑定
//        （文件内声明 / 显式注入 / Node 与 ECMAScript 全局白名单），未解析引用数必须为 0。
//     ② 注入完备性：billing/ 各文件从 deps 解构的每个名字，必须 ∈ server.js 装配点实传入参 ∪ 同目录上游模块导出句柄。
//        （解构不存在的属性只会得到静默 undefined，① 扫不出来，必须单独校验。）
//     ③ 时序（TDZ）：实参若是 const/let，其声明行必须早于装配行；回注句柄在 server.js 模块顶层被直接执行的位置
//        必须晚于回注行。
//   依赖：根目录 @babel/parser ＋ web/node_modules/@babel/traverse（与仓库既有测试工具链同源）。
//   用法：node scripts/guard-billing-injection.mjs        （本地提交前必过；pre-commit 钩子调用）
// ═══════════════════════════════════════════════════════════════════════
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const req = createRequire(path.join(ROOT, 'package.json'));
const webReq = createRequire(path.join(ROOT, 'web', 'package.json'));
const { parse } = req('@babel/parser');
const traverse = webReq('@babel/traverse').default;

const GLOBALS = new Set([
  // ECMAScript
  'globalThis', 'Infinity', 'NaN', 'undefined', 'eval', 'isFinite', 'isNaN', 'parseFloat', 'parseInt', 'decodeURI', 'decodeURIComponent',
  'encodeURI', 'encodeURIComponent', 'Array', 'ArrayBuffer', 'BigInt', 'BigInt64Array', 'BigUint64Array', 'Boolean', 'DataView', 'Date',
  'Error', 'EvalError', 'FinalizationRegistry', 'Float32Array', 'Float64Array', 'Function', 'Int16Array', 'Int32Array', 'Int8Array', 'Intl',
  'Map', 'Number', 'Object', 'Promise', 'Proxy', 'RangeError', 'ReferenceError', 'Reflect', 'RegExp', 'Set', 'SharedArrayBuffer', 'String',
  'Symbol', 'SyntaxError', 'TypeError', 'URIError', 'Uint16Array', 'Uint32Array', 'Uint8Array', 'Uint8ClampedArray', 'WeakMap', 'WeakRef',
  'WeakSet', 'JSON', 'Math', 'Atomics', 'BigInt', 'Iterator', 'AggregateError',
  // Node / Web 标准
  'console', 'process', 'Buffer', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'clearImmediate',
  'queueMicrotask', 'structuredClone', 'fetch', 'Headers', 'Request', 'Response', 'FormData', 'Blob', 'File', 'URL', 'URLSearchParams',
  'AbortController', 'AbortSignal', 'TextEncoder', 'TextDecoder', 'ReadableStream', 'WritableStream', 'TransformStream', 'crypto',
  'performance', 'navigator', 'WebSocket', 'MessageChannel', 'MessagePort', 'BroadcastChannel', 'CompressionStream', 'DecompressionStream',
  'TextEncoderStream', 'TextDecoderStream', 'atob', 'btoa', 'queueMicrotask', 'global', 'Event', 'EventTarget', 'CustomEvent',
]);

// 既有基线（E166.3 立项时实测，HEAD=3ced33b 即已存在；系原代码既有自由变量，与本次搬家无关）。
// 只允许减少：下列之外的任何未解析引用都会让本闸门变红；修复既有项后请同步从此处删除（棘轮只收紧）。
const BASELINE = {
  'server.js': ['TAROT_CARDS', 'url', 'natalSunZH', 'natalSunEN', '_dedupParagraphs', 'onChunk', '_didStream', 'heartbeat'],
  // 挂账（待主公裁决，本役按「零行为变更」逐字保留）：/api/sandbox/reset-familiar 自 E49（2026-10-14）起即漏声明
  // SB_URL / SB_KEY ⇒ 已登录调用一律落入 catch 返回 500 reset failed。修法＝该处理器内补两行 const（见 sandboxResetFamiliarHandler）。
  'billing/checkout.mjs': ['SB_URL', 'SB_KEY'],
};

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const fail = [];
const ok = (msg) => console.log(`  ✅ ${msg}`);

function analyze(rel) {
  const src = read(rel);
  const ast = parse(src, { sourceType: 'module', plugins: ['importAssertions', 'topLevelAwait', 'explicitResourceManagement'], errorRecovery: false, allowReturnOutsideFunction: true });
  const unresolved = new Map();   // name -> [lines]
  const moduleBindings = new Map(); // name -> { kind, line, refs: [{ line, topLevel }] }
  const file = { rel, ast, src, unresolved, moduleBindings };
  traverse(ast, {
    Program(p) {
      for (const [name, b] of Object.entries(p.scope.bindings)) {
        moduleBindings.set(name, { kind: b.kind, line: b.path.node.loc.start.line, refs: [] });
      }
    },
    ReferencedIdentifier(p) {
      const name = p.node.name;
      if (p.parentPath.isMemberExpression() && p.parent.property === p.node && !p.parent.computed) return;
      if (p.parentPath.isObjectProperty({ key: p.node }) && !p.parent.computed && !p.parent.shorthand) return;
      if (p.parentPath.isObjectMethod({ key: p.node })) return;
      const b = p.scope.getBinding(name);
      if (!b) { if (!GLOBALS.has(name)) { if (!unresolved.has(name)) unresolved.set(name, []); unresolved.get(name).push(p.node.loc.start.line); } return; }
      if (b.scope.path.isProgram()) {
        let q = p, topLevel = true;
        while (q && q.node && !q.isProgram()) {
          if (q.isFunction() || q.isArrowFunctionExpression() || q.isObjectMethod() || q.isClassMethod() || q.isClassPrivateMethod()) { topLevel = false; break; }
          q = q.parentPath;
        }
        const mb = moduleBindings.get(name);
        if (mb) mb.refs.push({ line: p.node.loc.start.line, topLevel });
      }
    },
  });
  return file;
}

const listDir = (dir) => fs.existsSync(path.join(ROOT, dir)) ? fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.mjs')).map((f) => `${dir}/${f}`).sort() : [];

// ── ① 自由标识符全扫 ──
console.log('① 自由标识符全扫（未解析引用必须为 0）');
const files = {};
for (const rel of [...listDir('billing'), ...listDir('companion'), 'server.js']) files[rel] = analyze(rel);
for (const [rel, f] of Object.entries(files)) {
  const base = new Set(BASELINE[rel] || []);
  const fresh = [...f.unresolved].filter(([n]) => !base.has(n));
  const legacy = [...f.unresolved].filter(([n]) => base.has(n));
  if (legacy.length) console.log(`  ⚠️ ${rel}：既有基线 ${legacy.length} 项（非本次搬家引入，见 BASELINE 注释）：` + legacy.map(([n, ls]) => `${n}@${ls.slice(0, 2).join('/')}`).join('、'));
  if (fresh.length) {
    fail.push(`① ${rel} 存在 ${fresh.length} 个未声明/漏注入标识符：` + fresh.map(([n, ls]) => `${n}@${ls.slice(0, 3).join('/')}`).join('、'));
  } else ok(`${rel}：0 个未解析引用（基线外）`);
}

// ── ② 注入完备性：billing 各文件解构名 ⊆ 实传入参 ∪ 上游模块导出 ──
console.log('② 注入完备性（billing/ 各文件解构名必须全部有来源）');
const server = files['server.js'];
const FACTORY = 'createBillingModule';
let callNode = null, callLine = 0;
traverse(server.ast, {
  CallExpression(p) {
    if (p.node.callee.type === 'Identifier' && p.node.callee.name === FACTORY) { if (callNode) fail.push(`② server.js 中 ${FACTORY}() 被调用多次`); callNode = p.node.arguments[0]; callLine = p.node.loc.start.line; }
  },
});
const passed = new Map(); // 实参名 -> line
if (!callNode || callNode.type !== 'ObjectExpression') fail.push(`② server.js 未找到 ${FACTORY}({...}) 装配调用`);
else {
  for (const prop of callNode.properties) {
    const k = prop.type === 'ObjectProperty' && prop.key.type === 'Identifier' ? prop.key.name : null;
    if (!k || !prop.shorthand) { fail.push(`② ${FACTORY} 实参必须为对象简写属性（第 ${prop.loc.start.line} 行）`); continue; }
    passed.set(k, prop.loc.start.line);
  }
}
const exported = new Map(); // 文件 -> 导出名集合
const destructured = new Map(); // 文件 -> 解构名集合
const LAYER = ['entitlements.mjs', 'webhook.mjs', 'checkout.mjs'];
const billingFiles = listDir('billing');
let bad = false;
for (const name of LAYER) {
  const rel = `billing/${name}`;
  if (!files[rel]) { fail.push(`② 缺少 ${rel}`); bad = true; continue; }
  const exp = new Set(), des = new Set();
  let n = 0;
  traverse(files[rel].ast, {
    ExportNamedDeclaration(p) {
      const d = p.node.declaration;
      if (!d || d.type !== 'FunctionDeclaration' || !d.id || !/^create[A-Z]\w*$/.test(d.id.name)) { fail.push(`② ${rel} 顶层导出必须且只能是装配函数`); bad = true; return; }
      n++;
      for (const st of d.body.body) {
        if (st.type === 'VariableDeclaration' && st.declarations.length === 1 && st.declarations[0].init && st.declarations[0].init.type === 'Identifier' && st.declarations[0].init.name === 'deps' && st.declarations[0].id.type === 'ObjectPattern') {
          for (const p2 of st.declarations[0].id.properties) if (p2.type === 'ObjectProperty') des.add(p2.key.name);
        }
      }
      for (const st of d.body.body) {
        if ((st.type === 'FunctionDeclaration' || st.type === 'VariableDeclaration') && st !== d.body.body[0]) {
          // 工厂函数顶格声明 = 搬入的模块级名字（随 api 导出）
          const names = st.type === 'FunctionDeclaration' ? [st.id.name] : st.declarations.map((x) => x.id.name);
          for (const x of names) if (x !== 'api') exp.add(x);
        }
      }
      // api 对象字面量里显式列出的导出名（处理器等）
      for (const st of d.body.body) {
        if (st.type === 'VariableDeclaration' && st.declarations[0].id.name === 'api' && st.declarations[0].init.type === 'ObjectExpression') {
          for (const pr of st.declarations[0].init.properties) if (pr.type === 'ObjectProperty' && pr.key.type === 'Identifier') exp.add(pr.key.name);
        }
      }
    },
  });
  if (n !== 1) { fail.push(`② ${rel} 装配函数数量异常（${n}）`); bad = true; }
  exported.set(rel, exp); destructured.set(rel, des);
}
const allExported = new Set([...exported.values()].flatMap((s) => [...s]));
for (const name of LAYER) {
  const rel = `billing/${name}`;
  if (!files[rel] || bad) continue;
  const missing = [...destructured.get(rel)].filter((k) => !passed.has(k) && !allExported.has(k));
  if (missing.length) fail.push(`② ${rel} 解构了未被注入的名字：${missing.join('、')}`);
  else ok(`${rel}：解构 ${destructured.get(rel).size} 项全部有来源`);
}
if (callNode && !bad) {
  // server.js 装配实参必须是 server.js 真实模块级绑定，且 ③ const/let 声明早于装配行
  for (const [k, line] of passed) {
    const mb = server.moduleBindings.get(k);
    if (!mb) fail.push(`② ${FACTORY} 实参 ${k}（第 ${line} 行）不是 server.js 的模块级绑定`);
    else if ((mb.kind === 'const' || mb.kind === 'let') && mb.line >= callLine) fail.push(`③ ${FACTORY} 实参 ${k} 为 ${mb.kind}（声明于第 ${mb.line} 行），晚于装配行 ${callLine} ⇒ TDZ`);
  }
  if (!fail.some((x) => x.startsWith('②') || x.startsWith('③'))) ok(`server.js：${passed.size} 项实参均为真实模块级绑定且声明早于装配行 ${callLine}`);
  // 回注句柄：server.js 中引用的 billing 导出名必须全部出现在 `const { ... } = billing;` 回注行
  const reinjectNode = (() => { let hit = null; traverse(server.ast, { VariableDeclarator(p) { if (!hit && p.node.init && p.node.init.type === 'Identifier' && p.node.init.name === 'billing' && p.node.id.type === 'ObjectPattern') hit = p.node; } }); return hit; })();
  const reLine = reinjectNode ? reinjectNode.loc.start.line : 0;
  const reNames = new Set(reinjectNode ? reinjectNode.id.properties.map((p) => p.key.name) : []);
  const stray = [];
  for (const name of allExported) {
    if (server.unresolved.has(name) && !(BASELINE['server.js'] || []).includes(name)) stray.push(`${name}@${server.unresolved.get(name).slice(0, 2).join('/')}`);
  }
  if (stray.length) fail.push(`② server.js 引用了 billing/ 的名字却未回注（运行时 ReferenceError）：${stray.join('、')}`);
  else ok(`server.js：引用到的 billing 句柄已全部回注（回注行 ${reLine}，共 ${reNames.size} 项）`);
  // ③ 回注句柄的模块顶层直接执行必须晚于回注行
  const tdz = [];
  for (const name of reNames) {
    const mb = server.moduleBindings.get(name);
    if (!mb) { fail.push(`② 回注名 ${name} 不是 server.js 模块级绑定`); continue; }
    for (const r of mb.refs) if (r.topLevel && r.line < reLine) tdz.push(`${name}@${r.line}`);
  }
  if (tdz.length) fail.push(`③ 回注句柄在回注行 ${reLine} 之前被模块顶层直接执行（TDZ）：${tdz.join('、')}`);
  else if (reNames.size) ok(`server.js：${reNames.size} 个回注句柄无「先执行后回注」`);
  // 晚绑定：attachFamiliar 必须在 companion 装配之后被调用，且实参齐备
  const attach = [];
  traverse(server.ast, { CallExpression(p) { const c = p.node.callee; if (c.type === 'MemberExpression' && c.object.type === 'Identifier' && c.object.name === 'billing' && c.property.name === 'attachFamiliar') attach.push(p.node); } });
  if (attach.length !== 1) fail.push(`③ billing.attachFamiliar() 调用次数应为 1（实际 ${attach.length}）`);
  else {
    const arg = attach[0].arguments[0];
    const compLine = (server.moduleBindings.get('companion') || {}).line || 0;
    const aLine = attach[0].loc.start.line;
    const keys = arg && arg.type === 'ObjectExpression' ? arg.properties.map((p) => (p.shorthand && p.key.type === 'Identifier' ? p.key.name : null)) : [];
    if (aLine < compLine) fail.push(`③ attachFamiliar()（第 ${aLine} 行）早于 companion 装配（第 ${compLine} 行）⇒ 实参 TDZ`);
    if (keys.some((k) => !k)) fail.push('③ attachFamiliar() 实参必须为对象简写属性');
    for (const k of keys) { const mb = server.moduleBindings.get(k); if (!mb) fail.push(`③ attachFamiliar() 实参 ${k} 不是 server.js 模块级绑定`); else if (mb.line > aLine) fail.push(`③ attachFamiliar() 实参 ${k}（声明于第 ${mb.line} 行）晚于调用行 ${aLine} ⇒ TDZ`); }
    const want = new Set(['FAMILIAR_CHART_SIG_RE', '_e1635ClearLock', '_e1635LockOnFirstPay', '_e1635Core', '_e1635ReadLock', '_e1651Hot']);
    const lack = [...want].filter((k) => !keys.includes(k));
    if (lack.length) fail.push(`③ attachFamiliar() 缺少晚绑定句柄：${lack.join('、')}`);
    if (!fail.some((x) => x.startsWith('③'))) ok(`server.js：attachFamiliar() 在 companion 装配后调用，${keys.length} 个晚绑定句柄齐备`);
  }
}

console.log('');
if (fail.length) {
  console.error('❌ [防漏注入硬拦截] 未通过：');
  for (const f of fail) console.error(`   - ${f}`);
  process.exit(1);
}
console.log('✅ [防漏注入硬拦截] 通过：billing/ 与 companion/ 全模块及 server.js 无未声明/漏注入标识符，注入完备、时序无 TDZ。');
