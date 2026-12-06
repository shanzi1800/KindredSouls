-- ═══════════════════════════════════════════════════════════════════════════
-- 🛡️ E162-刀三/刀五/刀八（主公军令 2026-12-03）：四档定价配额账本 + 双轨年报封卷锁 + 订阅建表
--   🔴 执行方式：由主公在 Supabase SQL Editor **手工执行**（Railway 启动链不自动跑 DDL）。
--   🔴 先在测试/本地环境验证，再上生产；严禁用生产库做探针写入。
--   🔴 RLS 铁律：全部开启 RLS；客户端仅允许 SELECT 本人行；
--      所有 INSERT / UPDATE / DELETE 严格锁定为服务端 service_role 经**原子 SQL 函数**执行（杜绝并发超刷）。
--   幂等：全文 if not exists / or replace，可重复执行。
-- ═══════════════════════════════════════════════════════════════════════════

-- ── 1. user_subscriptions：订阅档位 ──
create table if not exists public.user_subscriptions (
  user_id                 uuid primary key references auth.users(id) on delete cascade,
  tier                    text not null default 'free'
                            check (tier in ('free', 'monthly', 'annual')),
  status                  text not null default 'active'
                            check (status in ('active', 'past_due', 'canceled')),
  current_period_start    timestamptz,
  current_period_end      timestamptz,
  stripe_customer_id      text,
  stripe_subscription_id  text,
  updated_at              timestamptz not null default now()
);
alter table public.user_subscriptions enable row level security;
-- 仅服务端写入；本人只读
drop policy if exists "e162_sub_select_own" on public.user_subscriptions;
create policy "e162_sub_select_own" on public.user_subscriptions
  for select using (auth.uid() = user_id);

create or replace function public.e162_subscription_upsert(
  p_user_id uuid, p_tier text, p_status text,
  p_period_start timestamptz, p_period_end timestamptz,
  p_customer_id text, p_subscription_id text
) returns void
language sql security definer set search_path = public as $$
  insert into public.user_subscriptions
    (user_id, tier, status, current_period_start, current_period_end, stripe_customer_id, stripe_subscription_id, updated_at)
  values
    (p_user_id, p_tier, p_status, p_period_start, p_period_end, p_customer_id, p_subscription_id, now())
  on conflict (user_id) do update set
    tier = excluded.tier,
    status = excluded.status,
    current_period_start = coalesce(excluded.current_period_start, public.user_subscriptions.current_period_start),
    current_period_end = coalesce(excluded.current_period_end, public.user_subscriptions.current_period_end),
    stripe_customer_id = coalesce(excluded.stripe_customer_id, public.user_subscriptions.stripe_customer_id),
    stripe_subscription_id = coalesce(excluded.stripe_subscription_id, public.user_subscriptions.stripe_subscription_id),
    updated_at = now();
$$;
revoke all on function public.e162_subscription_upsert(uuid, text, text, timestamptz, timestamptz, text, text) from public, anon, authenticated;
grant execute on function public.e162_subscription_upsert(uuid, text, text, timestamptz, timestamptz, text, text) to service_role;

-- ── 2. user_quota_ledger：按 (user_id, cycle_key) 唯一 ──
create table if not exists public.user_quota_ledger (
  user_id              uuid not null references auth.users(id) on delete cascade,
  cycle_key            text not null,
  deep_reports_used    integer not null default 0 check (deep_reports_used >= 0),
  annual_reports_used  integer not null default 0 check (annual_reports_used >= 0),
  tarot_draws_used     integer not null default 0 check (tarot_draws_used >= 0),
  chat_pro_turns_used  integer not null default 0 check (chat_pro_turns_used >= 0),
  chat_lite_turns_used integer not null default 0 check (chat_lite_turns_used >= 0),
  daily_date           date,
  daily_reports_used   integer not null default 0 check (daily_reports_used >= 0),
  daily_tarot_used     integer not null default 0 check (daily_tarot_used >= 0),
  daily_chat_pro_used  integer not null default 0 check (daily_chat_pro_used >= 0),
  updated_at           timestamptz not null default now(),
  primary key (user_id, cycle_key)
);
alter table public.user_quota_ledger enable row level security;
drop policy if exists "e162_ledger_select_own" on public.user_quota_ledger;
create policy "e162_ledger_select_own" on public.user_quota_ledger
  for select using (auth.uid() = user_id);

-- 原子扣减：单条 upsert … where 守卫 ⇒ 并发请求串行化，超限不落账；单日超限 ⇒ 整笔回滚
create or replace function public.e162_quota_consume(
  p_user_id uuid, p_cycle_key text, p_bucket text,
  p_limit integer, p_daily_limit integer, p_today date, p_daily_bucket text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_field text; v_daily_field text; v_used integer;
begin
  case p_bucket
    when 'deep'      then v_field := 'deep_reports_used';   v_daily_field := coalesce(p_daily_bucket, 'daily_reports_used');
    when 'annual'    then v_field := 'annual_reports_used';  v_daily_field := null;
    when 'tarot'     then v_field := 'tarot_draws_used';     v_daily_field := coalesce(p_daily_bucket, 'daily_tarot_used');
    when 'chat_pro'  then v_field := 'chat_pro_turns_used';  v_daily_field := coalesce(p_daily_bucket, 'daily_chat_pro_used');
    when 'chat_lite' then v_field := 'chat_lite_turns_used'; v_daily_field := null;
    else raise exception 'unknown bucket %', p_bucket using errcode = 'P0E62';
  end case;

  insert into public.user_quota_ledger (user_id, cycle_key, daily_date)
  values (p_user_id, p_cycle_key, p_today)
  on conflict (user_id, cycle_key) do update set updated_at = public.user_quota_ledger.updated_at;

  -- 单日闸先行（与月计数同一事务；单日超限 ⇒ 整笔异常回滚 ⇒ 月计数不落账）
  if v_daily_field is not null and p_daily_limit is not null then
    execute format(
      'update public.user_quota_ledger set %I = case when daily_date = $3 then %1$I + 1 else 1 end, daily_date = $3 '
      || 'where user_id = $1 and cycle_key = $2 and (daily_date is distinct from $3 or %1$I < $4)',
      v_daily_field) using p_user_id, p_cycle_key, p_today, p_daily_limit;
    get diagnostics v_used = row_count;
    if v_used = 0 then
      raise exception 'daily cap' using errcode = 'P0E63';
    end if;
  end if;

  execute format(
    'update public.user_quota_ledger set %I = %1$I + 1, updated_at = now() '
    || 'where user_id = $1 and cycle_key = $2 and %1$I < $3',
    v_field) using p_user_id, p_cycle_key, p_limit;
  get diagnostics v_used = row_count;
  if v_used = 0 then
    raise exception 'month cap' using errcode = 'P0E64';
  end if;

  return jsonb_build_object('ok', true);
exception
  when sqlstate 'P0E63' then return jsonb_build_object('ok', false, 'reason', 'DAILY_CAP');
  when sqlstate 'P0E64' then return jsonb_build_object('ok', false, 'reason', 'CAP');
end;
$$;
revoke all on function public.e162_quota_consume(uuid, text, text, integer, integer, date, text) from public, anon, authenticated;
grant execute on function public.e162_quota_consume(uuid, text, text, integer, integer, date, text) to service_role;

-- 回滚（模型报错 ⇒ 不扣额度）
create or replace function public.e162_quota_rollback(
  p_user_id uuid, p_cycle_key text, p_bucket text, p_daily_limit integer, p_today date, p_daily_bucket text default null
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_field text; v_daily_field text;
begin
  case p_bucket
    when 'deep'      then v_field := 'deep_reports_used';   v_daily_field := coalesce(p_daily_bucket, 'daily_reports_used');
    when 'annual'    then v_field := 'annual_reports_used';  v_daily_field := null;
    when 'tarot'     then v_field := 'tarot_draws_used';     v_daily_field := coalesce(p_daily_bucket, 'daily_tarot_used');
    when 'chat_pro'  then v_field := 'chat_pro_turns_used';  v_daily_field := coalesce(p_daily_bucket, 'daily_chat_pro_used');
    when 'chat_lite' then v_field := 'chat_lite_turns_used'; v_daily_field := null;
    else raise exception 'unknown bucket %', p_bucket using errcode = 'P0E62';
  end case;
  execute format('update public.user_quota_ledger set %I = greatest(%1$I - 1, 0), updated_at = now() where user_id = $1 and cycle_key = $2', v_field)
    using p_user_id, p_cycle_key;
  if v_daily_field is not null then
    execute format('update public.user_quota_ledger set %I = case when daily_date = $3 then greatest(%1$I - 1, 0) else %1$I end where user_id = $1 and cycle_key = $2', v_daily_field)
      using p_user_id, p_cycle_key, p_today;
  end if;
  return jsonb_build_object('ok', true);
end;
$$;
revoke all on function public.e162_quota_rollback(uuid, text, text, integer, date, text) from public, anon, authenticated;
grant execute on function public.e162_quota_rollback(uuid, text, text, integer, date, text) to service_role;

-- 新周期重置（invoice.paid 续费 ⇒ 重置新月配额：月行本就不存在，这里幂等清零同名键）
create or replace function public.e162_ledger_reset(p_user_id uuid, p_cycle_key text default null) returns jsonb
language sql security definer set search_path = public as $$
  delete from public.user_quota_ledger
   where user_id = p_user_id and (p_cycle_key is null or cycle_key = p_cycle_key);
  select jsonb_build_object('ok', true);
$$;
revoke all on function public.e162_ledger_reset(uuid, text) from public, anon, authenticated;
grant execute on function public.e162_ledger_reset(uuid, text) to service_role;

-- ── 3. annual_report_archives：缘分与财富年报封卷 ──
create table if not exists public.annual_report_archives (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  module        text not null check (module in ('compat', 'wealth')),
  pair_sig      text,
  scene         text,
  lang          text not null,
  insight       text not null,
  period_start  date not null,
  period_end    date not null,
  meta          jsonb not null default '{}'::jsonb,
  created_at    timestamptz not null default now()
);
create index if not exists e162_annual_user_idx on public.annual_report_archives (user_id, module);
-- 🔴 12-06 生产预演实锤（PG17）：表级 UNIQUE 约束不接受表达式（42601，加括号亦败）⇒ 改为独立唯一索引；
--   唯一键列与表达式与原设计一字不改（语义等价），upsert 的 ON CONFLICT 按表达式推断命中本索引（探针实测）。
create unique index if not exists e162_annual_uniq on public.annual_report_archives (user_id, module, (coalesce(pair_sig, '')), (coalesce(scene, '')), lang, period_start);
alter table public.annual_report_archives enable row level security;
drop policy if exists "e162_annual_select_own" on public.annual_report_archives;
create policy "e162_annual_select_own" on public.annual_report_archives
  for select using (auth.uid() = user_id);

create or replace function public.e162_annual_archive_upsert(
  p_user_id uuid, p_module text, p_pair_sig text, p_scene text, p_lang text,
  p_insight text, p_period_start date, p_period_end date, p_meta jsonb default '{}'::jsonb
) returns jsonb
language sql security definer set search_path = public as $$
  insert into public.annual_report_archives
    (user_id, module, pair_sig, scene, lang, insight, period_start, period_end, meta)
  values
    (p_user_id, p_module, p_pair_sig, p_scene, p_lang, p_insight, p_period_start, p_period_end, p_meta)
  on conflict (user_id, module, coalesce(pair_sig, ''), coalesce(scene, ''), lang, period_start) do update set
    insight = excluded.insight, meta = excluded.meta
  returning jsonb_build_object('ok', true, 'row', to_jsonb(public.annual_report_archives.*));
$$;
revoke all on function public.e162_annual_archive_upsert(uuid, text, text, text, text, text, date, date, jsonb) from public, anon, authenticated;
grant execute on function public.e162_annual_archive_upsert(uuid, text, text, text, text, text, date, date, jsonb) to service_role;

create or replace function public.e162_annual_archive_read(
  p_user_id uuid, p_module text, p_pair_sig text, p_scene text, p_lang text
) returns jsonb
language sql security definer set search_path = public as $$
  -- 🔴 12-06 生产预演实锤（42803）：纯聚合查询不能按普通列排序 ⇒ 排序下沉子查询再聚合；行集与「最新在前」顺序不变，返回仍为 jsonb 数组
  select coalesce(jsonb_agg(to_jsonb(r)), '[]'::jsonb)
    from (
      select a.* from public.annual_report_archives a
       where a.user_id = p_user_id and a.module = p_module
         and coalesce(a.pair_sig, '') = coalesce(p_pair_sig, '')
         and coalesce(a.scene, '') = coalesce(p_scene, '')
         and a.lang = p_lang
       order by a.period_start desc
    ) r;
$$;
revoke all on function public.e162_annual_archive_read(uuid, text, text, text, text) from public, anon, authenticated;
grant execute on function public.e162_annual_archive_read(uuid, text, text, text, text) to service_role;

-- ── 4. stripe_webhook_events：Webhook 幂等去重（持久层）──
create table if not exists public.stripe_webhook_events (
  event_id     text primary key,
  received_at  timestamptz not null default now()
);
alter table public.stripe_webhook_events enable row level security;
create or replace function public.e162_webhook_event_first(p_event_id text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  insert into public.stripe_webhook_events (event_id) values (p_event_id);
  return true;
exception when unique_violation then return false;
end;
$$;
revoke all on function public.e162_webhook_event_first(text) from public, anon, authenticated;
grant execute on function public.e162_webhook_event_first(text) to service_role;

-- ── 5. user_active_sessions：订阅账号活跃设备登记（上限 2 台；第 3 台吊销最早会话）──
create table if not exists public.user_active_sessions (
  user_id       uuid not null references auth.users(id) on delete cascade,
  session_id    text not null,
  device_hint   text,
  last_seen_at  timestamptz not null default now(),
  primary key (user_id, session_id)
);
alter table public.user_active_sessions enable row level security;
drop policy if exists "e162_sess_select_own" on public.user_active_sessions;
create policy "e162_sess_select_own" on public.user_active_sessions
  for select using (auth.uid() = user_id);
create or replace function public.e162_session_admit(
  p_user_id uuid, p_session_id text, p_device_hint text, p_max integer default 2
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_revoked jsonb; v_out jsonb;
begin
  insert into public.user_active_sessions (user_id, session_id, device_hint, last_seen_at)
  values (p_user_id, p_session_id, p_device_hint, now())
  on conflict (user_id, session_id) do update set last_seen_at = now(), device_hint = coalesce(excluded.device_hint, public.user_active_sessions.device_hint);

  with ranked as (
    select session_id, row_number() over (order by last_seen_at desc) rn
      from public.user_active_sessions where user_id = p_user_id
  ), del as (
    delete from public.user_active_sessions s
     using ranked r
    where s.user_id = p_user_id and s.session_id = r.session_id and r.rn > p_max
    returning s.session_id
  )
  select coalesce(jsonb_agg(session_id), '[]'::jsonb) into v_revoked from del;

  select coalesce(jsonb_agg(jsonb_build_object('sessionId', session_id, 'lastSeenAt', last_seen_at)), '[]'::jsonb)
    into v_out from public.user_active_sessions where user_id = p_user_id order by last_seen_at desc;
  return jsonb_build_object('admitted', true, 'revoked', v_revoked, 'active', v_out);
end;
$$;
revoke all on function public.e162_session_admit(uuid, text, text, integer) from public, anon, authenticated;
grant execute on function public.e162_session_admit(uuid, text, text, integer) to service_role;

-- ═══ 完成 ═══
-- 验证（只读）：
--   select tablename from pg_tables where schemaname='public' and tablename in
--     ('user_subscriptions','user_quota_ledger','annual_report_archives','stripe_webhook_events','user_active_sessions');
--   select polname, polcmd from pg_policy where polname like 'e162_%';   -- 应仅 4 条 select 策略，零 insert/update/delete
