/**
 * E1637LoginPill.tsx —— 内页顶栏「登录」入口（E163.7 刀三）
 * ═══════════════════════════════════════════════════════════════════════════
 * 主公军令：首页沉浸开屏页保持极简无干扰（本组件**不挂首页**）；进入 /result 与 /wealth/report 后
 *   顶栏右上角保留克制清晰的未登录「登录」入口（6 语种对齐），已登录后展示账号态（脱敏邮箱）。
 * 真源：文案 loginGate.mjs::LOGIN_GATE_TEXT（内联字典，零机翻）。
 *   · fixed  ：右上角悬浮胶囊（缺省；与首页语种胶囊同锚位 top 24 / right 28、同暗夜磨砂材质）
 *   · inline ：流内形态（登录墙承接位内嵌）
 * 登录态：supabase.auth.getSession() 首帧＋onAuthStateChange 订阅 ⇒ 零轮询。
 * ═══════════════════════════════════════════════════════════════════════════
 */
import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
// @ts-ignore —— loginGate.mjs 为纯 JS 逻辑核（类型面 loginGate.d.mts）
import { openLoginGate, loginGateText, e1637MaskEmail, LOGIN_PILL_TESTID } from '../lib/loginGate.mjs';

const E1637LoginPill: React.FC<{ lang: string; variant?: 'fixed' | 'inline' }> = ({ lang, variant = 'fixed' }) => {
  const [email, setEmail] = useState<string | null>(null); // null＝未登录；string＝已登录邮箱
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!alive) return;
      setEmail(session?.user?.email || null);
      setChecked(true);
    }).catch(() => { if (alive) { setEmail(null); setChecked(true); } });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!alive) return;
      setEmail(session?.user?.email || null);
      setChecked(true);
    });
    return () => { alive = false; subscription.unsubscribe(); };
  }, []);

  const L = (lang || 'en').split('-')[0];
  const mask = email ? e1637MaskEmail(email) : '';
  const inline = variant === 'inline';
  const base: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: '6px',
    padding: inline ? '10px 22px' : '7px 15px',
    borderRadius: '999px',
    border: '1px solid rgba(212,175,55,0.32)',
    background: 'rgba(15,12,24,0.62)',
    color: '#F5EFE6', fontSize: '12px', fontWeight: 600,
    backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
    boxShadow: '0 2px 14px rgba(0,0,0,0.38)',
    whiteSpace: 'nowrap', overflowWrap: 'anywhere',
    fontFamily: 'inherit',
  };

  if (!checked) return <span data-testid={LOGIN_PILL_TESTID} data-state="checking" style={{ display: 'none' }} />;

  if (email) {
    // 已登录：账号态（脱敏邮箱；title 给完整邮箱供本人核对）
    return (
      <span
        data-testid={LOGIN_PILL_TESTID}
        data-state="in"
        title={email}
        aria-label={loginGateText('signedIn', L) + ' · ' + email}
        style={{ ...base, position: inline ? 'static' : 'fixed', top: inline ? undefined : 24, right: inline ? undefined : 28, zIndex: inline ? undefined : 60, maxWidth: 'min(62vw, 260px)', overflow: 'hidden', textOverflow: 'ellipsis', cursor: 'default' }}
      >
        <span aria-hidden="true" style={{ color: '#A5D6A7' }}>✓</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{mask || loginGateText('signedIn', L)}</span>
      </span>
    );
  }

  // 未登录：「登录」入口 ⇒ 唤起纯登录门（purchase 门文案不变；验证通过 ⇒ 整页刷新回填账号态）
  return (
    <button
      type="button"
      data-testid={LOGIN_PILL_TESTID}
      data-state="out"
      aria-label={loginGateText('signIn', L)}
      onClick={() => openLoginGate({ kind: 'login', source: 'header' })}
      style={{ ...base, position: inline ? 'static' : 'fixed', top: inline ? undefined : 24, right: inline ? undefined : 28, zIndex: inline ? undefined : 60, cursor: 'pointer' }}
    >
      <span aria-hidden="true">👤</span>
      <span>{loginGateText('signIn', L)}</span>
    </button>
  );
};

export default E1637LoginPill;
