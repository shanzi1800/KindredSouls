-- ═══════════════════════════════════════════════════════════════════════════
-- 🔒 E163.5（主公军令 2026-12-05）：账号级首次付费语种永久锁 —— user_locale_locks
--
-- 执行方式：主公在 Supabase SQL Editor **手工执行一次**（Railway 启动链不自动跑 DDL）。
-- 执行前：服务端 fail-open（权益照发、锁不落、启动后首次写锁告警一次）；
-- 执行后：首次付费自动落锁（Write-Once），无需重启服务。
--
-- 权限模型（防逃单 RLS 铁律）：
--   · 客户端（authenticated / anon）：仅本人行 SELECT 只读；严禁 insert / update / delete
--   · 写入与清除：仅后端 service_key（绕过 RLS）
--   · Write-Once 由「主键 user_id ＋ 服务端 INSERT … ON CONFLICT DO NOTHING」双保险保证
-- ═══════════════════════════════════════════════════════════════════════════

create table if not exists public.user_locale_locks (
  user_id          uuid primary key,                       -- 一账号一把锁（主键即幂等闸）
  locked_locale    text not null,                         -- zh | en | fr | es | th | vi
  locked_at        timestamptz not null default now(),    -- 首次付费落锁时刻
  first_order_sku  text not null default '',              -- 首付 SKU（single_report / resonance_bundle_3 / kindred_pass_monthly / kindred_vip_annual / 历史档名）
  constraint user_locale_locks_locale_chk check (locked_locale in ('zh', 'en', 'fr', 'es', 'th', 'vi'))
);

comment on table public.user_locale_locks is 'E163.5 账号级首次付费语种永久锁（Write-Once：首付语种永不可改；换语种须新邮箱）';
comment on column public.user_locale_locks.locked_locale is '首次付费时所选语种（枚举六语）';
comment on column public.user_locale_locks.first_order_sku is '触发落锁的首付 SKU';

-- 索引：user_id 为主键，无需额外索引。

-- ── RLS ──
alter table public.user_locale_locks enable row level security;

-- 客户端：本人行只读（供前端校准/排障；权威读取走 GET /api/me）
drop policy if exists "user_locale_locks_select_own" on public.user_locale_locks;
create policy "user_locale_locks_select_own"
  on public.user_locale_locks
  for select
  to authenticated
  using (auth.uid() = user_id);

-- 显式拒绝客户端写入（默认 deny；此处仅作可读声明，便于审计）
-- 注意：不创建任何 insert / update / delete 策略 ⇒ 客户端零写权限。

-- ── 沙盒测试复位（仅后端 service_key 调用；供「重置沙盒演练」清锁）──
-- 说明：清除走 REST DELETE（service_key 绕 RLS），无需额外函数。
