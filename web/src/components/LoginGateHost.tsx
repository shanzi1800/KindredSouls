/**
 * LoginGateHost.tsx —— 全局登录门宿主（E163.7 刀一/刀三）
 * ═══════════════════════════════════════════════════════════════════════════
 * 职责（与 SandboxCashier 全局宿主同构）：
 *   · 订阅 loginGate.mjs 开合总线；未唤起 ⇒ 零渲染。
 *   · 双通道同屏直出：① Google 一键登录——**整页重定向 redirectTo**（E72 铁律：禁用浏览器弹窗 API，防手机端拦截），
 *     12s 超时兜底提示改用邮箱验证码（绝不静默失败）；② 邮箱验证码——signInWithOtp → verifyOtp
 *     全程留在页内（兼容 Gmail + 别名与无 Google 账号用户）。
 *   · 登录后无感续接：页内验证通过 ⇒ purchase 门调 payload.resume(token, plan) 直拉对应档位收银台；
 *     Google 回跳 ⇒ /result 冷启动链消费 PENDING_CHECKOUT_KEY 续单（既有 E72 链，逐字不动）。
 *   · 收口：门被关闭而未登录 ⇒ 清意图键（防陈年意图劫持下一次登录）＋ payload.onClose（复位支付锁）。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
// @ts-ignore —— loginGate.mjs 为纯 JS 逻辑核（类型面 loginGate.d.mts）
import { subscribeLoginGate, getLoginGate, closeLoginGate, clearPendingCheckout, PENDING_CHECKOUT_KEY } from '../lib/loginGate.mjs';
import WealthLoginGate from './WealthLoginGate';

type GateState = {
  kind: 'purchase' | 'login';
  plan: string | null;
  source: string;
  resume: ((token: string, plan: string) => void) | null;
  onClose: (() => void) | null;
};

const GOOGLE_TIMEOUT_MS = 12000;

const _timeout = <T,>(p: Promise<T>, ms: number): Promise<T | 'timeout'> =>
  Promise.race([p, new Promise<'timeout'>((res) => setTimeout(() => res('timeout'), ms))]);

const LoginGateHost: React.FC<{ lang: string }> = ({ lang }) => {
  const [gate, setGate] = useState<GateState | null>(() => getLoginGate());
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleErr, setGoogleErr] = useState<string | null>(null);

  useEffect(() => subscribeLoginGate((v: GateState | null) => {
    setGate(v);
    if (v) { setGoogleErr(null); setGoogleBusy(false); } // 新唤起 ⇒ 通道状态复位
  }), []);

  // 收口（任意关闭路径皆走此函数 ⇒ 意图键清理＋支付锁复位）
  const doClose = () => {
    const prev = closeLoginGate();
    if (prev && prev.kind === 'purchase') clearPendingCheckout(localStorage);
    if (prev && prev.onClose) { try { prev.onClose(); } catch (_) { /* noop */ } }
  };

  // ⎋ Esc 关门（与收银台同律；Google 跳转在途不可关）
  useEffect(() => {
    if (!gate) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !googleBusy) doClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gate, googleBusy]);

  if (!gate) return null;

  const handleGoogle = async () => {
    setGoogleBusy(true);
    setGoogleErr(null);
    try {
      const L = (lang || 'en').split('-')[0];
      // 🔴 E72 铁律：整页重定向（redirectTo），禁用浏览器弹窗 API —— 手机浏览器拦截异步弹窗。
      //   · purchase（/result 全档位）：回跳 /result?intent=checkout ⇒ 冷启动链消费意图键续单；
      //   · login（顶栏胶囊）：回跳当前页原址（含 scene / 生辰全参），SDK 从 hash 取 session。
      const redirectUrl = gate.kind === 'purchase'
        ? window.location.origin + '/result?intent=checkout'
        : window.location.origin + window.location.pathname + window.location.search;
      if (gate.kind === 'purchase') {
        try {
          localStorage.setItem('ks_redirect_after_login', redirectUrl);
          localStorage.setItem('ks_return_to_result', 'true');
        } catch (_) { /* iOS 无痕模式 localStorage 可能抛错：不阻塞登录门 */ }
      }
      const oauth = supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: redirectUrl, queryParams: { hl: L === 'zh' ? 'zh-CN' : L } },
      }).then(({ error }) => error || null);
      // skipBrowserRedirect 缺省 false ⇒ 未出错时 SDK 已整页跳转 Google，不会执行到这里；
      // 网络不可达 Google 时 authorize 可能挂起 ⇒ 12s 超时回门内提示改用邮箱验证码。
      const err = await _timeout(oauth, GOOGLE_TIMEOUT_MS);
      if (err === 'timeout') setGoogleErr('timeout');
      else if (err) setGoogleErr(err.message || 'error');
    } finally {
      setGoogleBusy(false);
    }
  };

  const handleEmailVerified = (token: string) => {
    const cur = closeLoginGate();
    if (!cur) return;
    // 页内验证通道：意图由本宿主直接续接 ⇒ 先清意图键（登录态监听链不再二次续单，杜绝双拉收银台）
    clearPendingCheckout(localStorage);
    if (cur.kind === 'purchase' && cur.resume && cur.plan) {
      cur.resume(token, cur.plan);
      return;
    }
    // 纯登录：整页刷新 ⇒ 各子组件以新 session 重判账号态（跨会话报告/权益回填走既有 INITIAL_SESSION 链）
    window.location.reload();
  };

  return (
    <WealthLoginGate
      lang={(lang || 'en') as any}
      mode={gate.kind === 'login' ? 'login' : 'purchase'}
      googleBusy={googleBusy}
      googleErr={googleErr}
      onClose={doClose}
      onGoogle={handleGoogle}
      onEmailVerified={handleEmailVerified}
    />
  );
};

export default LoginGateHost;
