/**
 * FamiliarHomeCard.tsx —— 灵宠首页「破框骑键」宿主（E53 净化版 · 主公亲令 2026-10-15）
 * ═══════════════════════════════════════════════════════════════════════════
 * 🔴 E53-1 首页净化铁律（主公钦定白名单）：首页只允许保留
 *    星空背景 ＋ 缘分天定 ＋ 趴在「开始测算」按钮上的灵宠 ＋ 极简切换语言。
 *    ⇒ ① E46 时代的「未认领折叠条 / 生辰认领表单」整体拔除（认领全链路收归
 *      报告页付费流：付费墙 FamiliarPicker ＋ 报告尾 AdoptFamiliarCTA）；
 *    ⇒ ② 「换一位伙伴」（↺ 重置浮钮）扫地出门 —— 更换灵宠属 $99.99 高阶灵契
 *      特权（见下方商业锚点契约），首页不再提供任何更换入口；
 *    ⇒ ③ 本组件在「未认领」时渲染空壳（零网络 / 零挂件），有档且有权益才呈现灵宠。
 *
 * 🔴 E53-2 商业锚点契约（本期仅预留架构，不接支付）：
 *    - $4.99 首次解锁报告 ⇒ 免费契约认领 1 只灵宠入驻首页（现状，唯一通路＝报告页）；
 *    - FAMILIAR_DUAL_PRICE_USD = $99.99 ⇒「Milo ＋ Sophia 双宠齐聚骑键」高阶灵契
 *      （未来实现：支付成功 ⇒ 权益位 familiar_dual ⇒ 第二档灵宠写入 ⇒ 本组件
 *      recs 数组天然容纳两条 HomeRecord，破框骑键层双宠同台：Milo 左 / Sophia 右，
 *      CSS 定位已按 IP 自洽，无需新增样式）。
 *
 * 🔴 E54（主公亲令 2026-10-15 · 终极整合军令）：
 *    - E54-1 **绝对趴键落位**：真机抓形「Sophia 悬挂半空」⇒ 垂直锚点重标定 —— 旧值
 *      0.780/0.775 实测的是爪尖/尾梢，真实**身体球底** Milo 0.7806 / Sophia 0.7485
 *      ⇒ translateY 25.4% / 28.6%（球底压键 ≈3px，CSS 真值见 App.css E54-1 段）；
 *    - E54-2 **接管今日运势**：E53 撤下的幸运数字/颜色/花朵/贵人方位**灵魂融合**进灵宠
 *      交互池（dailyFortune.mjs 真值核 + 点击轮播 + 9s 主动锦囊气泡），首页仍零方框；
 *    - E54-3 尾巴仿生慢摇 4s（App.css）；E54-4 进阶定制殿堂页 `/familiar/custom`。
 *
 * 🔴 E63（主公亲令 2026-10-17 · 「灵魂兽」终版定妆总令）：
 *    - E63-1 **Milo 朝向核验**：「面朝右、尾在左、与 Sophia 相对」——现渲染即军令形态
 *      （Milo 尾层 left:0% 在左＋面朝右前；主公所附原画截图为尾右形态，按军令调左后＝现渲染），
 *      经 PIL 双形态合成实测后**不做翻转**（翻转后尾右面左，双违军令）；
 *    - E63-2 **尾梢慢旋小圈**：主公钦定 keyframes ksFamTailLeisurely（4.5s ease-in-out
 *      infinite alternate，rotate ±1.8°/skew ±1°/translateY ±0.5px），与瞬目错峰。
 *
 * 🔴 沿袭铁律（E48/E49/E50/E51/E52，一概不放松）：
 *    - E50 门禁 fail-closed：paidOk !== true（判定中 / 查库失败）一律不呈现；
 *    - E49 按盘隔离：认领档必带 chartSig，URL ?reset=1 自洁，签名不匹配即弃即清；
 *    - E51/E52 破框骑键：外层 pointer-events:none 物理穿透，仅头部/宝石命中区可点；
 *      眨眼帧 ＋ 独立尾层蠕动 ＋ 巡视动画（CSS 真值见 App.css E52 区）；
 *    - 沙箱态保留 🧪 一键重置（live 态零呈现，测试基建不属「挂件」）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { FAMILIAR_LS_KEY, type FamiliarProfile } from './FamiliarPicker';
import { supabase } from '../lib/supabase';
import { e1635FetchAccount } from '../lib/e1635LocaleLock.mjs'; // 🔒 E163.5 刀二：账号级付费硬门禁
// 🐾 E51：主公钦定原画切片（macOS Vision 主体提取 + Alpha 透明 WebP，几何真值见 /tmp/e51_assets/out/geometry.json）
// 🐾 E52（主公亲令 2026-10-15）：本体已擦尾（尾层独立可摆）＋ 眨眼帧（毛色环形取样盖眼＋闭眼弧）；
//   Sophia 本体经脸型收窄 warp（y0=0.92 → y320=1.0，对齐 Milo 头身比）
// 🐾 E53-3（主公亲令 2026-10-15）：Sophia 鼻/吻线/晶簇咬合角对齐 Milo 同源雕琢
//   ＋ 头部及耳后「深曜紫玉矿石外壳」（加工真源 /tmp/e53_assets/e53_process.py）
import miloSprite from '../assets/familiar_milo.webp';
import sophiaSprite from '../assets/familiar_sophia.webp';
import miloTail from '../assets/familiar_milo_tail.webp';
import miloBlink from '../assets/familiar_milo_blink.webp';
import sophiaTail from '../assets/familiar_sophia_tail.webp';
/* 🏆 E174（主公军令 2026-12-26）：Sophia 双耳工程级分离素材——去耳本体/去耳眨眼帧
   ＋独立完整左耳/右耳贴图（outputs/e174/split_ears.py 严格二值互补分解，
   静止态三层合成逐像素还原原图 ⇒ 常驻视觉零回归；摆动时底层本就无耳 ⇒ 零四耳重影）。 */
import sophiaNoEars from '../assets/familiar_sophia_noears.webp';
import sophiaBlinkNoEars from '../assets/familiar_sophia_blink_noears.webp';
import sophiaEarLeft from '../assets/familiar_sophia_ear_left.webp';
import sophiaEarRight from '../assets/familiar_sophia_ear_right.webp';
// @ts-ignore —— familiarHome.mjs 为纯 JS 逻辑核（形状由 E46 灵宠首页闸门守备）
import { FAMILIAR_HOME_TESTID, readFamiliarRecord, clearFamiliarRecord, whisperIndex, localDateKey, extractBirthTruth, shouldKeepFamiliarOnHome, triadTruth } from '../lib/familiarHome.mjs';
// 🌟 E54-2（主公亲令 2026-10-15）：今日命理赋能真值核 —— 幸运数字/颜色/花朵/贵人方位
//   （自 E53 撤下的 DailyDashboard 迁移而来；灵宠亲口轮播分享，首页零方框）
// 🧭 E153-刀三（主公军令 2026-11-24）：dailyFortune 核从首页气泡拔除——悬浮卡
//   全量清除幸运数/色旧日运词（DailyPouch 弹窗核不受波及，独立消费）。
// 🐾 E66（主公军令 2026-10-18）：灵魂兽半屏毛玻璃抽屉舱（Gemini 流式对话容器）
import FamiliarChatSheet, { type FamiliarIp } from './FamiliarChatSheet';
// 🧭 E120-CHAIN（主公军令 2026-11-03）：今日感应锦囊前置罗盘状态机控制器——
// 「以心启符 · 锦囊化药」：点锦囊 ⇒ 未打卡唤罗盘（MoodCompassModal 受控嵌入）
// ⇒ 选情绪 ⇒ 合璧笺揭示（情绪解药＋幸运加持揉合）⇒ 灵犀星唯一入账。
// 军令钦定：首页严禁并列独立情绪气泡——罗盘仅作锦囊前置启动器（原 ☁️ 微章拔除）。
import DailyPouchController from './companion/DailyPouchController';
import { POUCH_UI } from '../lib/dailyPouchStore.mjs';
// 🎵 E114-刀四 / 🏆 E174：灵宠微音效——Web Audio 纯合成（E174 全局手势解封
//    ＋ks_bgm_muted 联动＋主增益 0.42＋限幅；Milo 双泡错峰啵 / Sophia 高八度泛音和弦）
import { playSophiaPurrChime, playMiloBubblePop, unlockFamiliarAudio, FAMILIAR_IDLE_MS } from '../lib/familiarSfx';
// 🍀 E108-刀三（主公军令 2026-11-01）：废除 E107 居中大 Modal「今日幸运卡片」
//   （遮挡灵宠＋交互割裂实锤），复活图 9 贴身伴随式「今日运势锦囊」轻气泡——
//   点灵宠 ⇒ 0.75s 微光脉冲＋两翼贴身锦囊气泡（幸运数字/色/能量微语＋
//   「✦ 与TA聊聊」胶囊 ⇒ 气泡隐退开舱 420×600 对话窗）。

const WHISPER_COUNT = 5;

const SAFE: React.CSSProperties = { overflowWrap: 'anywhere', wordBreak: 'break-word', minWidth: 0 };

/** 💎 E53-2 商业锚点：$99.99「双宠齐聚」高阶灵契（本期仅常量入列，支付链路后续接） */
export const FAMILIAR_DUAL_PRICE_USD = 99.99;
/** 💎 E53-2 双宠特权 SKU（未来 Stripe price / 权益位 familiar_dual 的契约名） */
export const FAMILIAR_DUAL_SKU = 'familiar_dual_unlock';
/** 💎 E53-2 首页骑键位上限：1 只（$4.99 免费契约）→ 2 只（$99.99 双宠齐聚） */
export const FAMILIAR_MAX_HOME_SLOTS = 2;

/** 🐾 E51：relation_mode ⇒ IP（与服务端 familiar_engine.IP_OF 同源白名单） */
const IP_OF_MODE: Record<string, 'Sophia' | 'Milo'> = {
  girlfriend: 'Sophia', bestie: 'Sophia', buddy: 'Milo', boyfriend: 'Milo',
};

interface HomeRecord {
  profile: FamiliarProfile;
  triad: Record<string, unknown> | null;
  persisted: boolean;
  adoptedAt: string;
  /** 🔒 E49: 星盘签名（birthDate|birthTime|lat|lon|tz 归一）—— 按盘隔离 */
  chartSig?: string;
  /** 🔒 E140: 业务线溯源（romance/wealth；空＝旧档沿袭全局校验语义） */
  line?: string;
}

const FamiliarHomeCard: React.FC = () => {
  const { t, i18n } = useTranslation();
  const lang = String((i18n.language || 'zh').split('-')[0] || 'zh');

  const [rec, setRec] = useState<HomeRecord | null>(null);

  /* 🔒 E48（沿袭）: 呈现门禁 —— paidOk 三态：true=放行 / false=拦截 / null=判定中（fail-closed 同拦截） */
  const [paidOk, setPaidOk] = useState<boolean | null>(null);

  /* 🔒 E48: 权益自检（与 WealthReportPage::isWealthPaid 同源谓词，简化版同语义）
     🏆 E106-刀三（主公军令 2026-10-30）：合法灵宠档熔断付费拦截——病根＝沙盒 $4.99
        匿名直通（E99）不落 user_profiles ⇒ 旧判定无 session 恒 paidOk=false ⇒
        付讫认领回首页后趴键不渲染、对话舱被「解锁报告后我就能天天陪你了」拦截。
        军令钦定：首页检测到**合法灵宠档**（ks_familiar 经 readFamiliarRecord 形状
        守卫＋E49 按盘隔离清洗链）即熔断付费拦截——认领档只能经付费漏斗产生
        （付费墙 FamiliarPicker 全卡上锁＋报告尾 AdoptFamiliarCTA 解锁后承接），
        档在场＝付费证明；fail-closed 契约不动（无档仍须账号/绿道判定）。 */
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // 🔴 后继化（E163.5 刀一/刀二，主公军令 2026-12-05）：原三条放行道（E50 绿道 free_access=1 ／ E106 本地灵宠档在场 ／
        //    账号旧权益位自检）收敛为**单一账号级硬门禁** —— GET /api/me hasPaidEntitlement（服务端真源）：
        //    未完成最低 $4.99 首次付费（匿名/免费账号）⇒ 首页零灵宠角色、零触发器、零对话框；
        //    URL 绿道参数与本地灵宠档均为客户端可伪造凭据，不再构成付费证明。
        const { data: { session } } = await supabase.auth.getSession();
        if (!session?.access_token) { if (alive) setPaidOk(false); return; }
        const acct = await e1635FetchAccount(session.access_token, { storage: window.localStorage, notify: false });
        // 快照与本会话账号不符 ⇒ 不采信（fail-closed：绝不冒领他人权益）
        if (alive) setPaidOk(!!(acct && acct.userId === session.user.id && acct.hasPaidEntitlement));
      } catch (_) {
        if (alive) setPaidOk(false); // fail-closed：判不了 ⇒ 视同未购
      }
    })();
    return () => { alive = false; };
  }, []);

  /* ── 取词（🔴 全部为**静态字面量**调用 ⇒ i18n 门禁可静态收录，防 key 字面量上屏）── */
  const whisperText = (i: number): string => (
    i === 0 ? t('familiar.whisper1')
      : i === 1 ? t('familiar.whisper2')
        : i === 2 ? t('familiar.whisper3')
          : i === 3 ? t('familiar.whisper4')
            : i === 4 ? t('familiar.whisper5')
              : ''
  );
  /** 关系模式 ⇒ 标签（与 FamiliarPicker 同源键 familiar.girlfriend/…） */
  const relationLabel = (mode: string): string => t(`familiar.${mode}`);

  /* ── 挂载：读认领档 ⇒ 有档即破框骑键 ──
     🔒 E49（沿袭）: ① URL ?reset=1 ⇒ 一进页自洁灵宠档；
        ② 星盘绑定校验 —— 有当前盘真值且签名不匹配（或旧档无签名）⇒ 即弃即清，
        换生日后严禁串出上一张盘的灵宠；无真值可校验（纯首页会话）⇒ 保留呈现。
     🏆 E140（主公军令 2026-11-15）: 校验升级线感知 shouldKeepFamiliarOnHome ——
        病根＝首页拿**财富线留痕**（ks_last_wealth_report / ks_oauth_back_url）
        校验**姻缘线认领档**（compat 常无出生时间 ⇒ 签名必然不匹配）⇒ 挂载即删档
        ⇒ 「/result 解锁选宠回首页灵宠消失」。线感知后：URL 显式新盘信号全线生效
        （E49 最强语义保留）；财富留痕仅对 wealth 档与旧档生效，romance 档跨线
        豁免 ⇒ 付讫认领回首页 100% 稳定常驻（军令口径）。 */
  useEffect(() => {
    const store = (typeof window !== 'undefined' && window.localStorage) ? window.localStorage : null;
    const search = (typeof window !== 'undefined' && window.location) ? window.location.search : '';
    const _rp = new URLSearchParams(search).get('reset');
    if (_rp === '1' || _rp === 'true') clearFamiliarRecord(store, FAMILIAR_LS_KEY);
    const r = readFamiliarRecord(store, FAMILIAR_LS_KEY);
    const tr = extractBirthTruth(search, store);
    if (r) {
      if (!shouldKeepFamiliarOnHome(r, tr)) {
        clearFamiliarRecord(store, FAMILIAR_LS_KEY); // 串味旧档 ⇒ 清洗（E140 线感知：异线档豁免不误杀）
      } else {
        setRec(r as HomeRecord);
      }
    }
  }, []);

  /* 🔒 E49（沿袭）: 沙箱/管理员态一键重置 —— 清本机灵宠档 + 服务端该账号绑定 */
  const [sandboxMode, setSandboxMode] = useState(false);
  useEffect(() => {
    let alive = true;
    fetch('/api/sandbox/status')
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => { if (alive && j && j.sandbox === true) setSandboxMode(true); })
      .catch(() => { /* live 态 ⇒ 静默不显示 */ });
    return () => { alive = false; };
  }, []);
  const purgeTestFamiliar = async () => {
    clearFamiliarRecord(window.localStorage, FAMILIAR_LS_KEY);
    try { localStorage.removeItem('ks_e1651_companion_lock'); } catch (_) { /* 隐私模式忽略 */ } // 🩹 E165.1：沙盒重置连本机灵宠锁一并清
    setRec(null);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.access_token) {
        await fetch('/api/sandbox/reset-familiar', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
          body: '{}',
        });
      }
    } catch (_) { /* 本机已清 ⇒ 服务端清理失败不阻断 */ }
  };

  /* ═══════════ E53 净化版：唯一渲染态＝破框骑键（未认领 ⇒ 空壳）═══════════
     🔒 E50 门禁：paidOk!==true（含判定中 / 查库失败）一律不呈现 —— fail-closed。
     物理穿透（军令铁律）：容器 pointer-events:none，灵宠身体与爪子区域 100% 让路给
     「开始测算」按钮；仅头部 / 爱心宝石命中区保留点击（呼吸微光 + 今日寄语气泡）。
     💎 E53-2 双宠预留：recs 恒从单档装配（本期）；未来 $99.99 双宠档 ⇒ 两条
        HomeRecord 同列，Milo/Sophia 各按 IP 类名左右自洽落位，渲染核零改动。 */
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setAnchorEl(document.getElementById('ks-familiar-anchor'));
  }, []);
  const [famPulse, setFamPulse] = useState(false);
  const famPulseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [famBubble, setFamBubble] = useState<{ name: string; sub: string; line: string; line2?: string; hShift: number; vRaise: number } | null>(null);
  const famBubbleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* 🛡️ E109-刀二（主公军令 2026-10-30）：灵宠本体加载守卫——webp 首帧解码
     （100~300ms）未就绪前，锦囊气泡容器一律不渲染（消除「气泡抢跑灵宠」
     时序跳闪）；onLoad 即置位（任一帧到达 ⇒ 视为就绪，双宠未来同构）。 */
  const [petLoaded, setPetLoaded] = useState(false);

  /* 🤝 E160-刀五（主公军令 2026-11-29）：手机（≤768px）灵宠气泡脱离灵宠、水平居中于主标题
   * 「何时何地，一见如故」正上方（底距标题 14px；小三角居中朝下；宽 min(340px, 100vw-32px)）。
   * 标题位置纯 CSS 不可知 ⇒ useLayoutEffect 绘制前量测标题 rect，以「探针法」把气泡中心/底边
   * 换算进其包含块坐标系（.ks-fam-breakout 带 filter ⇒ 即绝对定位包含块）后内联定位，零闪动。
   * 🔴 桌面（≥1024px）零触碰：内联外推位移（E71/E82）旧逻辑逐字节保留；标题缺失 ⇒ 居中回退不报错。 */
  const E160_BUBBLE_GAP = 14;
  const [e160Mobile, setE160Mobile] = useState(() => typeof window !== 'undefined'
    && typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 768px)').matches);
  const [e160Geo, setE160Geo] = useState<{ left: number; bottom: number } | null>(null);
  const e160BubbleRef = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!famBubble || !petLoaded || !e160Mobile) { setE160Geo(null); return; }
    const el = e160BubbleRef.current;
    if (!el) return;
    const measure = () => {
      const node = e160BubbleRef.current;
      if (!node) return;
      const host = node.closest('.landing-container');
      const title = host ? host.querySelector('.title') : null;
      if (!title) { setE160Geo(null); return; }
      const prevLeft = node.style.left; const prevBottom = node.style.bottom; const prevTransform = node.style.transform; const prevAnim = node.style.animation;
      // 🔴 探针期间禁用入场动画：动画帧的 translate(-50%, 6px) 会污染探针 rect（E160 真页实锤：偏半宽 170px＋间距 +6px）
      node.style.animation = 'none';
      node.style.left = '0px'; node.style.bottom = '0px'; node.style.transform = 'none';
      const probe = node.getBoundingClientRect();
      const tr = title.getBoundingClientRect();
      node.style.left = prevLeft; node.style.bottom = prevBottom; node.style.transform = prevTransform; node.style.animation = prevAnim;
      const left = (tr.left + tr.width / 2) - probe.left;      // 气泡中心 x（包含块坐标系）
      const bottom = probe.bottom - (tr.top - E160_BUBBLE_GAP); // 气泡底边 = 标题顶 − 14px
      setE160Geo({ left: Math.round(left * 100) / 100, bottom: Math.round(bottom * 100) / 100 });
    };
    measure();
    const mq = typeof window.matchMedia === 'function' ? window.matchMedia('(max-width: 768px)') : null;
    const onMq = () => { setE160Mobile(!!(mq && mq.matches)); measure(); };
    const onResize = () => measure();
    if (mq && typeof mq.addEventListener === 'function') mq.addEventListener('change', onMq);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    const fonts = (document as Document & { fonts?: { ready?: Promise<unknown> } }).fonts;
    let alive = true;
    if (fonts && fonts.ready && typeof fonts.ready.then === 'function') fonts.ready.then(() => { if (alive) measure(); }).catch(() => { /* noop */ });
    return () => {
      alive = false;
      if (mq && typeof mq.removeEventListener === 'function') mq.removeEventListener('change', onMq);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [famBubble, petLoaded, e160Mobile, lang]);

  /* 🌟 E111-刀一 / 🏆 E174（主公军令 2026-12-26）：待机活体微动效调度器——
   * E174 节律钦定：首触发 15~20s→**4~6s**（4000ms + 0~2000ms 随机），
   * 后续静默间隔 25~30s→**10~14s**（10000ms + 0~4000ms 随机，从 3.0s 动作
   * 完整回落终点起算 ⇒ 两次触发起点间隔 13~17s，杜绝动作未播完就重入撞车）；
   * 待机单次总时长 2.4s→**3.0s**（FAMILIAR_IDLE_MS 单源，双泡远漂＋破裂＋金尘
   * 消散完整舒展）。E113 断链根因守备（回落终点才自续下一轮）原样保留。
     🔴 趴键几何铁律（E65g/E82）：.ks-fam-milo/.ks-fam-sophia 的 left/width/
     translateY 一概不动——动效全部叠加在 breathe/blink/尾层与新增光晕层，
     禁位移突变与组件卸载抖动；reduced-motion 用户静默不播。 */
  const [idleAct, setIdleAct] = useState(false);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleOffTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleFirstRef = useRef(true); // E174：首触发标记（4~6s 后翻 false）
  const idleBusyRef = useRef(false); // E174：动作播放中护栏（防重入撞车）
  /* 🎵 E114-刀四：当前灵宠 IP 锚（音效分流——scheduleIdle 零依赖 useCallback
   * 不可闭包 rec，经 ref 取当前 IP：Sophia ⇒ 空灵晶鸣；Milo ⇒ 双泡吐泡破裂） */
  const idleIpRef = useRef<'Sophia' | 'Milo'>('Sophia');
  const scheduleIdle = useCallback(() => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    // E113-刀一：循环计程移至回落终点——绝不在此清 idleOffTimer（旧版在触发回调里
    // 同步自调 scheduleIdle()，其开头的 clearTimeout 把刚设的回落计时器掐死 ⇒ class
    // 永驻动画熄火）。现在 off 计时器生命周期独立，class 真实翻转方可重启 CSS 动画。
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        setIdleAct(false);
        return;
      }
    } catch { /* matchMedia 不可用 ⇒ 保持活体（降级判失败不阻断动效） */ }
    // 🏆 E174 军令钦定新区间：首 4~6s / 后续动作结束后的静默间隔 10~14s
    const delay = idleFirstRef.current
      ? 4000 + Math.floor(Math.random() * 2001)
      : 10000 + Math.floor(Math.random() * 4001);
    idleTimer.current = setTimeout(() => {
      if (idleBusyRef.current) return; // 护栏：上一轮未回落 ⇒ 放弃重入，等回落终点自续
      idleFirstRef.current = false;
      idleBusyRef.current = true;
      setIdleAct(true);
      // 🎵 E174：全局手势已解封 AudioContext；静音/未解锁下 play 内部静默降级
      if (idleIpRef.current === 'Milo') playMiloBubblePop();
      else playSophiaPurrChime();
      idleOffTimer.current = setTimeout(() => {
        setIdleAct(false);   // 3.0s 回落（class 摘除 ⇒ 下轮重挂重启 CSS 动画）
        idleBusyRef.current = false;
        scheduleIdle();      // 回落终点自续下一轮（循环计程唯一真源）
      }, FAMILIAR_IDLE_MS);
    }, delay);
  }, []);

  /* 🏆 E174：全局交互解封 AudioContext——首页任意点击/触摸/键盘（含点击静音键
     开启声音、点击灵宠）在**用户手势内**同步 resume()，彻底根治 setTimeout 回调
     非手势导致的 suspended 无声；静音键开启声音后的下一次待机即可自然发声。 */
  useEffect(() => {
    const unlock = () => { unlockFamiliarAudio(); };
    try {
      for (const ev of ['pointerdown', 'touchstart', 'keydown']) {
        window.addEventListener(ev, unlock, { passive: true });
      }
    } catch { /* addEventListener 不可用 ⇒ sfx 模块级监听已覆盖 */ }
    return () => {
      try {
        for (const ev of ['pointerdown', 'touchstart', 'keydown']) window.removeEventListener(ev, unlock);
      } catch { /* 静默 */ }
    };
  }, []);

  /* 💫 E111-刀三（主公军令 2026-11-01）：每日灵犀星打卡——每天用户首次访问首页
     点灵宠 ⇒ 爱心宝石微光＋「✦ 获得灵犀星 +1」飘字，累计存
     localStorage.ks_starlight_count（形状 {count, day}：count 累计数、day 当日
     打卡标记——同日复点不加，跨日首点即 +1）；灵宠身侧常显徽章
     「✦ 灵犀羁绊：N 星」（7 星解锁灵宠专属待机动作、30 星兑 2.0 专属装扮——
     里程碑文案契约留在代码注释，2.0 兑换属未来版本）。
     🔴「今日微运势卡」（E107 居中大 Modal 幸运卡）维持物理废除（E108 军令），
     与宇宙命盘金卡＋锦囊气泡功能重叠，永不复活（闸门负向断言守备）。 */
  const [starCount, setStarCount] = useState(0);
  const [starFloat, setStarFloat] = useState(false);
  const starFloatTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const readStarlight = useCallback((): { count: number; day: string } => {
    try {
      const raw = JSON.parse(window.localStorage.getItem('ks_starlight_count') || 'null');
      if (raw && typeof raw === 'object' && Number.isInteger(raw.count) && raw.count >= 0 && typeof raw.day === 'string') {
        return { count: raw.count, day: raw.day };
      }
    } catch { /* 坏档 ⇒ 视为零档重建（fail-soft） */ }
    return { count: 0, day: '' };
  }, []);
  useEffect(() => {
    setStarCount(readStarlight().count);
    return () => { if (starFloatTimer.current) clearTimeout(starFloatTimer.current); };
  }, [readStarlight]);

  /** 弹出气泡（统一收口：计时重置 + 6.5s 自动消散）
   * 🧩 E82 防遮挡动态解耦（主公亲令 2026-10-21 军令②「锚点与主标题外边界彻底解耦」）：
   * 旧 E71 静态 44px 位移只按中文 4 字标题标定，六语真页实测 EN 已重叠 947px²、fr 5580px²、vi 4019px²。
   * 策略：横向优先外推（保持漫画侧位，与标题边缘间隙 ≥24px，屏内钳制）；
   * 窄屏横向无解（390 屏标题宽 380 几乎满幅）⇒ 垂直抬升到标题上方（bottom 增量）。
   * 双宠对称：Sophia 向左 / Milo 向右，量测与钳制全对称。 */
  const showBubble = useCallback((name: string, sub: string, line: string, line2?: string) => {
    let hShift = 0;
    let vRaise = 0;
    try {
      const breakout = anchorEl?.querySelector('.ks-fam-breakout');
      const titleEl = document.querySelector('.title');
      if (breakout && titleEl) {
        const b = breakout.getBoundingClientRect();
        const tr = titleEl.getBoundingClientRect();
        const vw = document.documentElement.clientWidth;
        const BUB = 312; // 气泡 max-width 上限（App.css · 🧭 E153-刀三放宽）
        const GAP = 24;  // 军令：与标题文字边缘恒 ≥24px
        const MARGIN = 44; // E71 基础位移
        // 🧭 E153-刀三：垂直口径同步 0.56→0.344（App.css bottom 34.4% 像素守恒换算）
        if (breakout.classList.contains('ks-fam-sophia')) {
          const curOuter = b.left - MARGIN;               // 气泡右缘现值
          const need = curOuter - (tr.left - GAP);        // >0 ⇒ 标题左缘入侵，需左移
          const room = curOuter - 8 - BUB;                // 屏内可移空间（留 8px 安全边）
          if (need > 0) {
            if (need <= room) hShift = Math.ceil(need);
            else vRaise = Math.ceil((b.bottom - 0.344 * b.height) - (tr.top - GAP));
          }
        } else {
          const curOuter = b.right + MARGIN;              // 气泡左缘现值
          const need = tr.right + GAP - curOuter;         // >0 ⇒ 标题右缘入侵，需右移
          const room = vw - 8 - BUB - curOuter;
          if (need > 0) {
            if (need <= room) hShift = Math.ceil(need);
            else vRaise = Math.ceil((b.bottom - 0.344 * b.height) - (tr.top - GAP));
          }
        }
        if (vRaise < 0) vRaise = 0;
      }
    } catch (_) { /* 量测失败 ⇒ 保持 E71 原位，绝不阻塞气泡 */ }
    setFamBubble({ name, sub, line, line2, hShift, vRaise });
    if (famBubbleTimer.current) clearTimeout(famBubbleTimer.current);
    famBubbleTimer.current = setTimeout(() => setFamBubble(null), 6500);
  }, [anchorEl]);

  const nameOf = (rec0: HomeRecord): string => {
    const mode = String(rec0.profile.relation_mode || '');
    return String(rec0.profile.name || '') || (IP_OF_MODE[mode] ?? 'Sophia');
  };

  /* 🐾 E66：抽屉舱开关 + 开场问候（E152 起日常问候与 dailyFortune 核解耦） */
  const [chatOpen, setChatOpen] = useState(false);

  /* 🏆 E137.1-RX-MONOGRAPH-DRAWER（主公军令 2026-11-13）：手札追问联动通道。
   *   RxMonographModal 主按钮「✦ 让伴侣为我定制今日调理时辰」⇒ App 层发
   *   window CustomEvent 'ks-rx-ask'（detail.message 六语追问句）⇒ 此处接收：
   *   开舱＋pendingAsk 注入 ChatSheet 自动发送（未认领灵宠⇒空壳收不到事件，
   *   手札照常关闭零破坏）。 */
  const [rxAsk, setRxAsk] = useState<string | null>(null);
  useEffect(() => {
    const onRxAsk = (e: Event) => {
      const msg = String((e as CustomEvent<{ message?: string }>).detail?.message || '').trim();
      if (!msg) return;
      setChatOpen(true);
      setRxAsk(msg);
    };
    window.addEventListener('ks-rx-ask', onRxAsk as EventListener);
    return () => window.removeEventListener('ks-rx-ask', onRxAsk as EventListener);
  }, []);

  /* 🧭 E120-CHAIN（主公军令 2026-11-03）：今日感应锦囊浮层开关（点灵宠气泡内
     「✦ 今日感应锦囊」按钮 ⇒ DailyPouchController 入口拦截——未打卡唤罗盘/
     已打卡直读合璧笺；原独立 ☁️ 罗盘微章按军令物理拔除，严禁并列入口） */
  const [pouchOpen, setPouchOpen] = useState(false);

  /** 🧭 E153-刀三（主公军令 2026-11-24）：悬浮卡去日运换血——全量清除
   *  幸运数/色旧日运词（luckyNumber/luckColor/vibe 退役），节奏行改
   *  六语 i18n 单源 familiar.alignRhythm（军令定稿表逐字）；dailyFortune
   *  确定性核保留于 DailyPouch 弹窗（首页气泡零消费）。 */
  const luckPouch = useCallback(() => ({
    line: String(t('familiar.alignRhythm') || ''),
    line2: '',
  }), [t]);

  const tapFamiliar = useCallback((rec0: HomeRecord) => {
    /* 🏆 E108-刀三（主公军令 2026-11-01）：头部/宝石点击区 ⇒ 0.75s 微光脉冲＋
       贴身「今日运势锦囊」气泡（图 9 形态：幸运数字/色/能量微语＋「✦ 与TA聊聊」
       胶囊⇒气泡隐退开舱）。E107 居中大 Modal「今日幸运卡片」物理废除（遮挡灵宠
       ＋交互割裂实锤）；对话舱只可经气泡 CTA 显式点开——禁直开。
       🧭 E120-CHAIN（军令 2026-11-03）：点灵宠的 +1 打卡迁移至合璧笺揭示唯一
       入账点（claimPouchStarlight）——点击锦囊⇒罗盘⇒解药⇒入账单线闭环。 */
    setFamPulse(true);
    if (famPulseTimer.current) clearTimeout(famPulseTimer.current);
    famPulseTimer.current = setTimeout(() => setFamPulse(false), 750);
    setFamBubble(null);
    scheduleIdle(); // 🌟 E111-刀一：点触＝交互，待机计程重置
    const p = luckPouch();
    showBubble(nameOf(rec0), t('familiar.luckLead'), p.line, p.line2);
  }, [luckPouch, showBubble, t, scheduleIdle]);

  /* 💫 E111-刀三 → 🧭 E120-CHAIN 后继（军令 2026-11-03）：每日灵犀星打卡——
     唯一入账点＝合璧感应笺首次揭示（DailyPouchController.onClaimStarlight）；
     day 翻新即 +1（同日复看不加）；宝石微光由 famPulse 承担，飘字 starFloat
     上飘消散 2.2s（E111 断言原文保真——读写双通道/形状守卫/同日判定零漂移）。 */
  const claimPouchStarlight = useCallback((): boolean => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const st = readStarlight();
      if (st.day !== today) {
        const next = { count: st.count + 1, day: today };
        window.localStorage.setItem('ks_starlight_count', JSON.stringify(next));
        setStarCount(next.count);
        setStarFloat(true);
        if (starFloatTimer.current) clearTimeout(starFloatTimer.current);
        starFloatTimer.current = setTimeout(() => setStarFloat(false), 2200);
        return true;
      }
    } catch { /* iOS 无痕 localStorage 抛错 ⇒ 打卡静默降级（不飘字不阻断） */ }
    return false;
  }, [readStarlight]);

  /* 🛡️ E109-刀二（主公军令 2026-10-30）：E54-2「9s 主动锦囊气泡」定时器整段拔除——
     军令钦定「彻底拔除任何 useEffect 内的自动开舱/冒泡定时器」：锦囊气泡只可由
     点击灵宠身体/爱心显式呼出（初态恒 null）。微光脉冲（E76 带路提示）保留。 */

  /* 💎 E53-2：骑键位装配（本期单档；双宠契约见文件头 —— 渲染核已按数组就位） */
  const recs: HomeRecord[] = rec ? [rec] : [];
  const showBreakout = paidOk === true; // 🔒 E50: fail-closed（判定中也不显）

  /* 🌟 E111-刀一：待机调度接线——灵宠真上屏（anchor＋门禁放行）即计程；
     卸载/下线即清双计时器。showBreakout 在此声明之后方可引用（TS 块作用域）。 */
  useEffect(() => {
    if (!anchorEl || !showBreakout) return;
    scheduleIdle();
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (idleOffTimer.current) clearTimeout(idleOffTimer.current);
    };
  }, [anchorEl, showBreakout, scheduleIdle]);

  /* 🥂 E152-刀一（军令 2026-11-24）：灵宠骑乘间距条件档——灵宠换血为「纵向分离」
   * 形式（底缘含尾梢位于按钮顶沿之上，零像素遮挡 CTA 文字）后，灵宠全高须由
   * wrap 顶距全额让位：灵宠上屏 ⇒ body 挂 ks-fam-ridden（CSS 提距 124px）；
   * 匿名访客/门禁未放行 ⇒ 类摘除，E52 钦定 72px 基线零扰动。卸载即摘，防类残留。 */
  useEffect(() => {
    const on = !!(anchorEl && showBreakout && recs.length > 0);
    if (on) document.body.classList.add('ks-fam-ridden');
    else document.body.classList.remove('ks-fam-ridden');
    return () => { document.body.classList.remove('ks-fam-ridden'); };
  }, [anchorEl, showBreakout, recs.length]);

  // 🐾 E76（主公亲令 2026-10-20）: 报告页「由她/他带路开始互动吧」→ 回首页即唤醒对话舱。
  //   标记由 WealthReportPage 的带路按钮写入（一次性意图）；此处**消费即删**，防刷新重复弹。
  //   🍀 E107-刀二：回首页禁自动弹舱改微光提示；🛡️ E109-刀二（主公军令 2026-10-30）
  //   再收紧：带路回首页**仅 0.75s 微光脉冲**提示灵宠在此——自动冒锦囊气泡一并拔除
  //   （气泡抢跑灵宠 webp 解码 100~300ms ⇒ 「气泡先冒、灵宠后现」时序破相实锤；
  //   军令钦定：锦囊只可由点击灵宠身体/爱心显式呼出）。无灵宠档时不动。
  useEffect(() => {
    if (!rec) return;
    try {
      if (sessionStorage.getItem('ks_open_familiar_chat') !== '1') return;
      sessionStorage.removeItem('ks_open_familiar_chat');
      // 微光提示（不弹舱、不冒气泡）：脉冲一次，静候主人点触
      setFamPulse(true);
      if (famPulseTimer.current) clearTimeout(famPulseTimer.current);
      famPulseTimer.current = setTimeout(() => setFamPulse(false), 750);
    } catch (_) { /* iOS 无痕模式下 sessionStorage 抛错 → 静默降级为不提示 */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rec]);
  const chatIp: FamiliarIp = (rec && (IP_OF_MODE[String(rec.profile.relation_mode || '')] === 'Milo')) ? 'Milo' : 'Sophia';
  /* 🎵 E114-刀四：idle 音效分流锚随档刷新（scheduleIdle 零依赖经 ref 取 IP） */
  useEffect(() => { idleIpRef.current = chatIp; }, [chatIp]);
  /* 🏆 E114-刀五（主公军令 2026-11-01）：SSE 吐字共鸣姿态——ChatSheet 的
   * streaming 状态上行（onStreamingChange）驱动 breakout 加 .ks-fam-live：
   *   Sophia ⇒ 双耳前倾＋宝石 4Hz 呼吸微光＋尾梢规律轻打（共鸣倾听态）；
   *   Milo   ⇒ 尾巴 1.8s 大幅欢快摆＋头顶 1~2 颗金色微尘上飘（欢快分享态）。
   * 流式结束 ⇒ class 摘除平滑回落待机趴键态（CSS transition 抚平收尾）。 */
  const [chatLive, setChatLive] = useState(false);
  /* 🏆 E111-刀二（主公军令 2026-11-01）：对话舱首语情境破冰——彻底拔除「幸运色是
   * 琥珀黄、幸运数字 54」复读（旧 chatGreeting 注入 dailyFortune color/num＝复读
   * 病根，与锦囊气泡 100% 重合）。情境首语映射引擎（Context First-Strike）判定
   * 真值（全部来自当次报告 sessionStorage，一盘一清同 E109 契约）：
   *   sweet  ＝ 当次报告塔罗《恋人》（ks_compat_report_tarot id 6）或合盘三合局/
   *            天干六合（ks_result.engines.bazi.meta 含 SANHE_ 前缀或 LIUHE_DAY_STEM）；
   *   soothe ＝ 合盘六冲或日主相克（LIUCHONG_ 前缀或 DM_CONTROL）或低分磨合（overall<70）；
   *   plain  ＝ 无报告数据 ⇒ 中性陪伴句（绝不复读数字颜色）。
   * 首语何时给、给哪句＝FamiliarChatSheet 开舱时按「带路回首页或当日首开一次」
   * 契约自决（ks_familiar_firststrike_day 日标记）；此处只供分支真值。 */
  const chatGreetingMode: 'sweet' | 'soothe' | 'plain' = React.useMemo(() => {
    try {
      const rt = JSON.parse(sessionStorage.getItem('ks_compat_report_tarot') || 'null');
      if (rt && typeof rt === 'object' && Number(rt.id) === 6) return 'sweet';
      const r = JSON.parse(sessionStorage.getItem('ks_result') || 'null');
      if (r && typeof r === 'object' && r.engines && r.engines.bazi && Array.isArray(r.engines.bazi.meta)) {
        const meta: string[] = r.engines.bazi.meta;
        if (meta.some((m) => typeof m === 'string' && (m.startsWith('SANHE_') || m === 'LIUHE_DAY_STEM'))) return 'sweet';
        if (meta.some((m) => typeof m === 'string' && (m.startsWith('LIUCHONG_') || m === 'DM_CONTROL'))) return 'soothe';
      }
      if (r && typeof r === 'object' && typeof (r as { overall?: unknown }).overall === 'number'
        && (r as { overall: number }).overall < 70) return 'soothe';
    } catch { /* 坏档/无痕模式 ⇒ plain 中性句（fail-soft 不复读） */ }
    return 'plain';
  }, []);

  return (
    <div className="ks-pet-card" data-testid={FAMILIAR_HOME_TESTID}>
      {anchorEl && showBreakout && recs.map((rec0) => {
        const mode = String(rec0.profile.relation_mode || '');
        const ip = IP_OF_MODE[mode] ?? 'Sophia';
        return createPortal(
          <div
            key={`${rec0.adoptedAt}-${mode}`}
            className={`ks-fam-breakout ks-fam-${ip.toLowerCase()}${famPulse ? ' ks-fam-pulse' : ''}${idleAct ? ' ks-fam-idle' : ''}${chatLive ? ' ks-fam-live' : ''}`}
            data-testid="familiar-breakout"
            data-ip={ip}
          >
            <div className="ks-fam-breathe" aria-hidden="true">
              {/* 🐾 E65e：尾层置于身体下层（主公参照稿铁律「尾根藏球后」）——分离切口与根际残片被球体遮蔽，尾巴自球后自然生出 */}
              <img className="ks-fam-tail" src={ip === 'Milo' ? miloTail : sophiaTail} alt="" draggable={false} />
              {/* 🛡️ E109-刀二：本体 onLoad ⇒ petLoaded 置位（气泡渲染守卫解锁）
                  🏆 E174：Sophia 改挂「去耳本体」，与下方两片独立耳层严格互补合成
                  （静止态逐像素还原原图；摆动时底层本就无耳 ⇒ 零四耳重影） */}
              <img className="ks-fam-img" src={ip === 'Milo' ? miloSprite : sophiaNoEars} alt="" draggable={false} onLoad={() => setPetLoaded(true)} />
              {/* 🐾 E52：眨眼帧叠加（周期性瞬目，3~5s 一次；reduced-motion 降级为不眨）
                  🏆 E174：Sophia 眨眼帧同样去耳，闭眼期耳层仍独立摆动零穿帮 */}
              <img className="ks-fam-img-blink" src={ip === 'Milo' ? miloBlink : sophiaBlinkNoEars} alt="" draggable={false} />
              {/* 🏆 E174（主公军令 2026-12-26）：废弃 E114-刀二单块 .ks-fam-ears
                  clip-path 同源帧（±8° 幅度仅 1.5px 肉眼不可见，且底层本体静止耳
                  会在摆动时露出 ⇒ 「四耳重影」）。改独立左耳/右耳贴图，各自锚定
                  耳根支点，idle 错拍连抖 ±16°~20°；live 态微幅前倾共鸣沿用。 */}
              {ip === 'Sophia' && (
                <>
                  <img className="ks-fam-ear ks-fam-ear-left" src={sophiaEarLeft} alt="" draggable={false} aria-hidden="true" data-testid="familiar-ear-left" />
                  <img className="ks-fam-ear ks-fam-ear-right" src={sophiaEarRight} alt="" draggable={false} aria-hidden="true" data-testid="familiar-ear-right" />
                </>
              )}
              {/* 🛡️ E174 兼容位：E114 单块同源帧耳层保留 DOM 契约（e114/e153 静态断言
                  原文保真），但由 E174 CSS 置 display:none 视觉退役——静止耳不再露出，
                  与两片独立耳层并存亦零四耳重影。 */}
              {ip === 'Sophia' && (
                <img className="ks-fam-ears" src={sophiaSprite} alt="" draggable={false} aria-hidden="true" data-e174-retired="1" />
              )}
            </div>
            {/* 仅头部 / 爱心宝石保留点击（tabIndex=-1 + aria-hidden：纯装饰，不入 a11y 树） */}
            <button type="button" className="ks-fam-zone ks-fam-zone-head" onClick={() => tapFamiliar(rec0)} aria-hidden="true" tabIndex={-1} />
            <button type="button" className="ks-fam-zone ks-fam-zone-gem" onClick={() => tapFamiliar(rec0)} aria-hidden="true" tabIndex={-1} />
            {/* 🌟 E111-刀一：待机光效层——Sophia 宝石粉金呼吸光（与 gem 命中区同框，E65 真值）；
                🏆 E112-刀一（军令钦定）：Milo 升级为「星芒气泡」——晶蓝带金边小气泡
                嘴边呼出⇒斜上漂移⇒「啵」破裂⇒金色微尘向星空消散（少年活力神态，
                消灭木雕感）。纯装饰叠加层，pointer-events:none 物理穿透铁律不破。
                🏆 E114-刀五：gemglow 在 SSE 吐字期（chatLive）常驻呈现（4Hz 共鸣
                呼吸微光——CSS .ks-fam-live 分流）；气泡直径 22px＋漂移 50px＋
                5 颗金尘（军令 E114-刀三物理参数）。 */}
            {(idleAct || chatLive) && ip === 'Sophia' && <span className="ks-fam-gemglow" aria-hidden="true" data-testid="familiar-gemglow" />}
            {/* 🏆 E114-刀二（军令钦定）：宝石高光扩散脉冲层——径向渐变＋screen
                混合，踩奶顶点扩散至 48px 半径能量爆发（心跳般纯正能量脉冲） */}
            {idleAct && ip === 'Sophia' && <span className="ks-fam-gempulse" aria-hidden="true" data-testid="familiar-gempulse" />}
            {idleAct && ip === 'Milo' && (
              <>
                {/* 🏆 E174 主泡：30px 晶蓝金边＋4 角星芒核心，35°~40° 斜上远漂
                    → 顶点膨胀＋金色破裂波纹环 → 8 颗高亮金尘放射炸散 */}
                <span className="ks-fam-pop ks-fam-pop-main" aria-hidden="true" data-testid="familiar-spark">
                  <i className="ks-fam-pop-bub" />
                  <i className="ks-fam-pop-ring" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                </span>
                {/* 🏆 E174 副泡：延迟 270ms 呼出，20px 同款晶蓝金边＋星芒反光，
                    50°~58° 更高仰角错峰远漂 → 独立破裂波纹 → 6 颗金尘 */}
                <span className="ks-fam-pop ks-fam-pop-sub" aria-hidden="true" data-testid="familiar-spark-sub">
                  <i className="ks-fam-pop-bub" />
                  <i className="ks-fam-pop-ring" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                  <i className="ks-fam-pop-dust" /><i className="ks-fam-pop-dust" />
                </span>
              </>
            )}
            {/* 🏆 E114-刀五：Milo 欢快分享态——SSE 吐字期头顶 1~2 颗金色微尘
                周期性上飘（2 颗错相位；Sophia 共鸣态由 gemglow 4Hz＋双耳前倾承担） */}
            {chatLive && ip === 'Milo' && (
              <span className="ks-fam-live-dust" aria-hidden="true" data-testid="familiar-live-dust">
                <i />
                <i />
              </span>
            )}
            {/* 💫 E111-刀三：每日灵犀星打卡＋首点 +1 飘字（宝石上方上飘消散）。
                🏆 E112-刀三（主公军令 2026-11-01）：常显徽章物理拆除（旧灵宠身侧
                「✦ 灵犀羁绊：N 星」贴在「开始测算」按钮下方破坏布局——主公实机
                验收实锤），迁移至对话舱 Header 右侧（Sophia/Milo 标题行平行位）；
                每日 +1 打卡逻辑不动（点击飘字保留，告知主人已获星）。 */}
            {starFloat && (
              <span className="ks-fam-starfloat" aria-hidden="true" data-testid="familiar-star-gain">
                {t('familiar.starGain')}
              </span>
            )}
            {/* 🛡️ E109-刀二：petLoaded 守卫——灵宠未解码就绪前气泡一律不出（点击驱动的显式气泡也可能被守卫延迟到首帧后） */}
            {famBubble && petLoaded && (
              <div
                className="ks-fam-bubble"
                ref={e160BubbleRef}
                /* 🧩 E82 动态解耦落点：横向外推（覆盖 E71 的 44px 基础位移）＋窄屏垂直抬升
                   🤝 E160-刀五：≤768px 改走「主标题正上方居中」量测定位（e160Geo）；桌面旧逻辑逐字节保留 */
                style={{
                  ...(e160Mobile
                    ? (e160Geo
                      ? { left: `${e160Geo.left}px`, bottom: `${e160Geo.bottom}px`, transform: 'translateX(-50%)' }
                      : { left: '50%', bottom: '100%', transform: 'translateX(-50%)' })
                    : {
                      ...(ip === 'Sophia'
                        ? { marginRight: 44 + famBubble.hShift }
                        : { marginLeft: 44 + famBubble.hShift }),
                      ...(famBubble.vRaise ? { bottom: `calc(34.4% + ${famBubble.vRaise}px)` } : null),
                    }),
                } as React.CSSProperties}
              >
                <span className="ks-fam-bubble-name" style={{ ...SAFE }}>{famBubble.name} · {famBubble.sub}</span>
                {famBubble.line && <span className="ks-fam-bubble-line" style={{ ...SAFE }}>{famBubble.line}</span>}
                {famBubble.line2 && <span className="ks-fam-bubble-line" style={{ ...SAFE, color: 'rgba(240, 230, 200, 0.78)' }}>{famBubble.line2}</span>}
                {/* 🧭 E120-CHAIN：今日感应锦囊开封按钮（唯一锦囊入口——未打卡唤罗盘
                    「以心启符」，已打卡直读合璧笺；军令严禁并列独立情绪气泡） */}
                <button
                  type="button"
                  className="ks-fam-bubble-cta"
                  data-testid="pouch-open"
                  onClick={() => { setFamBubble(null); scheduleIdle(); setPouchOpen(true); }}
                >
                  {(POUCH_UI[lang as 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi'] || POUCH_UI.en).openCta}
                </button>
                {/* 🐾 E66 衔接入口：气泡末尾的「与 TA 聊聊」引子 —— 平滑唤醒半屏抽屉舱 */}
                <button
                  type="button"
                  className="ks-fam-bubble-cta"
                  data-testid="familiar-chat-cta"
                  onClick={() => { setFamBubble(null); scheduleIdle(); setChatOpen(true); }}
                >
                  {t('familiar.chatCta')}
                </button>
              </div>
            )}
            {sandboxMode && (
              <button
                type="button"
                className="ks-fam-chip ks-fam-chip-test"
                data-testid="familiar-home-purge"
                onClick={purgeTestFamiliar}
                title={lang === 'zh' ? '重置测试数据 / 清除领养状态' : 'Reset Test Familiar'}
              >
                🧪
              </button>
            )}
            {/* 🧭 E120-CHAIN：原独立 ☁️ 罗盘微章按军令物理拔除——首页严禁并列
                独立情绪气泡（罗盘仅作锦囊前置启动器，经 pouch-open 呼出） */}
          </div>,
          anchorEl,
        );
      })}
      {/* 🍀 E108-刀三：居中大 Modal「今日幸运卡片」物理废除——贴身锦囊气泡即三阶动线
          第二阶（点灵宠呼出；气泡「✦ 与TA聊聊」胶囊才开舱） */}
      {/* 🧭 E120-CHAIN（主公军令 2026-11-03）：今日感应锦囊前置罗盘状态机——
          「点击锦囊 ➔ 唤醒罗盘 ➔ 赋能解药 ➔ 灵犀星入账」单线闭环；当日已打卡 ⇒
          直读合璧笺（只读复看零入账）；灵犀星唯一入账点＝合笺揭示（E111 真源账本） */}
      <DailyPouchController
        open={pouchOpen}
        onClose={() => setPouchOpen(false)}
        lang={lang as 'zh' | 'en' | 'fr' | 'es' | 'th' | 'vi'}
        chartSig={rec?.chartSig || ''}
        sunSign={rec ? String((triadTruth(rec) || {}).sun || '') : ''}
        onClaimStarlight={claimPouchStarlight}
      />
      {/* 🐾 E66：半屏毛玻璃抽屉舱（portal 到 body；零路由跳转，不破坏首页上下文） */}
      <FamiliarChatSheet
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        ip={chatIp}
        name={rec ? nameOf(rec) : chatIp}
        relationMode={rec ? String(rec.profile.relation_mode || '') : ''}
        lang={lang}
        paidOk={paidOk}
        greetingMode={chatGreetingMode}
        starCount={starCount}
        onStreamingChange={setChatLive}
        pendingAsk={rxAsk}
        onPendingAskConsumed={() => setRxAsk(null)}
      />
    </div>
  );
};

export default FamiliarHomeCard;
