import React from 'react';
import { useTranslation } from 'react-i18next';
import { e1635Text } from '../lib/e1635LocaleLock.mjs';

/**
 * 🔒 E163.5 刀二/刀三（主公军令 2026-12-05）：付费前明示 —— 语种永久锁预告条
 *   · 挂载位：/result 与 /wealth/report 支付按钮下方
 *   · 文案：权威字典 locale_lock_prepay_notice（六语逐字；{lang} 代入当前所选语种原生名称）
 *   · 法/西/泰/越长句受控多行换行（.ks-e1635-prepay-notice；泰语 overflow-wrap: anywhere / line-height: 1.55）
 */
interface E1635PrepayNoticeProps { lang?: string }

const E1635PrepayNotice: React.FC<E1635PrepayNoticeProps> = ({ lang }) => {
  const { i18n } = useTranslation();
  const loc = String(lang || i18n.language || 'en').split('-')[0] || 'en';
  return (
    <p className="ks-e1635-prepay-notice" data-testid="e1635-prepay-notice" role="note">
      {e1635Text('locale_lock_prepay_notice', loc)}
    </p>
  );
};

export default E1635PrepayNotice;
