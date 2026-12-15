/**
 * E1704 出站绊线（审计测试预载模块，零外网零大模型）
 *   用法：node --import ./test/tools/e1704_tripwire.mjs server.js
 *   劫持 https.request（safeFetch 底层）与 globalThis.fetch：
 *     · 目标为 LLM 域名（deepseek / googleapis / groq）⇒ 追加一行到 E1704_TRIPWIRE_LOG，并返回「立即 error」的桩，绝不触网；
 *     · 其余域名原样放行。
 *   日志只记「方法 + 主机」，不记 URL 查询串（防 key 回显）。
 */
import fs from 'node:fs';
import https from 'node:https';
import http from 'node:http';
import { EventEmitter } from 'node:events';

const LOG = process.env.E1704_TRIPWIRE_LOG || '';
const LLM = /deepseek\.com|googleapis\.com|groq\.com/i;
const note = (how, host) => { try { if (LOG) fs.appendFileSync(LOG, `${how} ${host}\n`); } catch (_) {} };
const hostOf = (opts, fallback) => (typeof opts === 'string' ? opts : (opts?.hostname || opts?.host || fallback || ''));

// 立即 error 的 ClientRequest 桩（调用方的 req.on('error') 会接住 ⇒ Promise reject ⇒ 走各路由既有 catch 链）
const stubReq = (host) => {
  const r = new EventEmitter();
  const err = new Error(`E1704_TRIPWIRE_BLOCKED ${host}`);
  r.write = () => true;
  r.end = () => { setImmediate(() => r.emit('error', err)); return r; };
  r.destroy = () => r;
  r.setTimeout = () => r;
  r.setHeader = () => r;
  return r;
};

for (const mod of [https, http]) {
  const orig = mod.request.bind(mod);
  mod.request = (opts, ...rest) => {
    const host = String(hostOf(opts, rest[0]?.hostname));
    if (LLM.test(host)) { note(`${mod === https ? 'https' : 'http'} ${host}`); return stubReq(host); }
    return orig(opts, ...rest);
  };
}

const origFetch = globalThis.fetch;
if (typeof origFetch === 'function') {
  globalThis.fetch = (input, init) => {
    const url = typeof input === 'string' ? input : (input?.url || String(input || ''));
    let host = '';
    try { host = new URL(url).hostname; } catch (_) {}
    if (LLM.test(host)) { note(`fetch ${host}`); return Promise.reject(new Error(`E1704_TRIPWIRE_BLOCKED ${host}`)); }
    return origFetch.call(globalThis, input, init);
  };
}
