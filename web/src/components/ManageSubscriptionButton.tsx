import React, { useState } from 'react';
// @ts-ignore —— Supabase 客户端（登录态 token 取用）
import { supabase } from '../lib/supabase';

/**
 * 🛠️ E170.8（主公军令 2026-12-15 · A2）：「管理订阅 / Manage Subscription」入口——兑现付费墙「随时取消」。
 *   点击 ⇒ POST /api/billing/portal ⇒ 拿到 url 后 **整页跳转 window.location.href**（🔴 严禁 window.open 弹窗）。
 *   沙盒 / 无真实 Stripe Customer ID ⇒ 服务端返回 { sandbox: true }，本组件展示清晰提示、不跳转。
 */
const I18N = {
  zh: { label: '管理订阅', sandbox: '当前为沙盒演练环境，订阅管理门户将在正式收款开通后生效。', fail: '暂时无法打开订阅管理，请稍后再试。' },
  en: { label: 'Manage Subscription', sandbox: 'You are in the sandbox rehearsal mode. The subscription portal activates once live payments are enabled.', fail: 'The subscription portal could not be opened right now. Please try again later.' },
  fr: { label: 'Gérer l’abonnement', sandbox: 'Vous êtes en mode bac à sable. Le portail d’abonnement sera actif dès l’ouverture des paiements réels.', fail: 'Le portail d’abonnement est indisponible pour le moment. Réessayez plus tard.' },
  es: { label: 'Gestionar suscripción', sandbox: 'Estás en el entorno de pruebas. El portal de suscripción se activará cuando se habiliten los pagos reales.', fail: 'No se pudo abrir el portal de suscripción. Inténtalo más tarde.' },
  th: { label: 'จัดการการสมาชิก', sandbox: 'ขณะนี้อยู่ในโหมดทดลองแบบแซนด์บ็อกซ์ ระบบจัดการการสมาชิกจะเปิดใช้เมื่อเปิดรับชำระเงินจริง', fail: 'ขณะนี้ยังเปิดหน้าจัดการการสมาชิกไม่ได้ โปรดลองใหม่ภายหลัง' },
  vi: { label: 'Quản lý đăng ký', sandbox: 'Bạn đang ở chế độ thử nghiệm. Cổng quản lý đăng ký sẽ hoạt động khi thanh toán thực được bật.', fail: 'Hiện chưa thể mở cổng quản lý đăng ký. Vui lòng thử lại sau.' },
} as const;

interface Props { lang: string }

const ManageSubscriptionButton: React.FC<Props> = ({ lang }) => {
  const t = (I18N as Record<string, any>)[String(lang || '').slice(0, 2)] || I18N.en;
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');

  const open = async () => {
    if (busy) return;
    setBusy(true);
    setNote('');
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const token = session && session.access_token;
      if (!token) { setNote(t.fail); return; }
      const r = await fetch('/api/billing/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: '{}',
      });
      const j = await r.json().catch(() => null);
      if (r.ok && j && j.url) {
        // 🔴 整页跳转（严禁 window.open 弹窗）
        window.location.href = j.url;
        return;
      }
      setNote(j && j.sandbox ? t.sandbox : t.fail);
    } catch {
      setNote(t.fail);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div data-testid="e1708-manage-subscription" lang={lang} style={{ marginTop: '10px', textAlign: 'center' }}>
      <button
        type="button"
        onClick={open}
        disabled={busy}
        style={{
          padding: '8px 14px', borderRadius: '10px', minHeight: '40px',
          border: '1px solid rgba(212,175,55,.45)', background: 'rgba(212,175,55,.08)',
          color: '#D4AF37', fontSize: '13px', fontWeight: 700, cursor: busy ? 'not-allowed' : 'pointer',
          opacity: busy ? 0.6 : 1, whiteSpace: 'normal', lineHeight: 1.4,
        }}
      >
        <span className="ks-e162-copy" style={{ overflowWrap: 'anywhere' }}>{busy ? '⏳ ...' : `✦ ${t.label}`}</span>
      </button>
      {note && (
        <div className="ks-e162-copy" data-testid="e1708-manage-subscription-note" lang={lang} style={{ fontSize: '12px', color: '#c9b98a', lineHeight: 1.55, marginTop: '6px', overflowWrap: 'anywhere' }}>
          {note}
        </div>
      )}
    </div>
  );
};

export default ManageSubscriptionButton;
