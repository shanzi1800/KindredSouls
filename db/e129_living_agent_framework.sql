-- ═══════════════════════════════════════════════════════════════════
-- E129-LIVING-SOUL-COMMERCE（军师令 2026-11-09 · E128-LIVING-SOUL-COMMERCE 实施版）
-- 刀一：主动伴生智能体节律底座 —— 三表预埋
--   ① user_unresolved_loops 未决事件挂账表（跨轮次主动回溯关心）
--   ② user_mood_logs       情绪心流时间序列表（罗盘情绪静默入库）
--   ③ lunar_calendar_events 月相与天象异动字典（swisseph 天文真值 2026-11~2027-12）
-- 铁律：RLS 全表启用；lunar 字典 service_role 写 / anon+authenticated 读；
--       loops/mood 用户仅可读写自身行（auth.uid() 隔离）。
-- ═══════════════════════════════════════════════════════════════════

-- ── ① 未决事件挂账表 ──
create table if not exists public.user_unresolved_loops (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  event_summary     text not null check (char_length(event_summary) between 2 and 500),
  target_person_name text check (target_person_name is null or char_length(target_person_name) <= 60),
  event_context     jsonb not null default '{}'::jsonb,
  status            text not null default 'pending' check (status in ('pending', 'resolved')),
  created_at        timestamptz not null default now(),
  check_in_after    timestamptz,
  resolved_at       timestamptz
);
create index if not exists idx_loops_user_pending on public.user_unresolved_loops (user_id, status, created_at desc);
alter table public.user_unresolved_loops enable row level security;
drop policy if exists "loops own read" on public.user_unresolved_loops;
create policy "loops own read" on public.user_unresolved_loops
  for select using (auth.uid() = user_id);
drop policy if exists "loops own insert" on public.user_unresolved_loops;
create policy "loops own insert" on public.user_unresolved_loops
  for insert with check (auth.uid() = user_id);
drop policy if exists "loops own update" on public.user_unresolved_loops;
create policy "loops own update" on public.user_unresolved_loops
  for update using (auth.uid() = user_id);

-- ── ② 情绪心流时间序列表 ──
--    mood_key 白名单五原型与前端罗盘 E120/E123 同源：
--    melancholy / agitated / longing / radiant / grateful
create table if not exists public.user_mood_logs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  mood_key          text not null check (mood_key in ('melancholy','agitated','longing','radiant','grateful')),
  moon_phase        text,
  transit_aspect_id text,
  log_date          date not null default current_date,
  created_at        timestamptz not null default now()
);
create index if not exists idx_mood_user_date on public.user_mood_logs (user_id, log_date desc);
alter table public.user_mood_logs enable row level security;
drop policy if exists "mood own read" on public.user_mood_logs;
create policy "mood own read" on public.user_mood_logs
  for select using (auth.uid() = user_id);
drop policy if exists "mood own insert" on public.user_mood_logs;
create policy "mood own insert" on public.user_mood_logs
  for insert with check (auth.uid() = user_id);

-- ── ③ 月相与天象异动字典 ──
--    event_type：new_moon（新月·显化）/ full_moon（满月·释放）/ mercury_retrograde（水逆·预留）
--    peak_time 为 swisseph 天文真值（UTC）；manifestation_theme 由服务端按 zodiac_sign 查表注入。
create table if not exists public.lunar_calendar_events (
  id                  uuid primary key default gen_random_uuid(),
  event_type          text not null check (event_type in ('new_moon','full_moon','mercury_retrograde')),
  zodiac_sign         text check (zodiac_sign in ('Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces')),
  peak_time           timestamptz not null,
  manifestation_theme jsonb not null default '{}'::jsonb,
  created_at          timestamptz not null default now(),
  unique (event_type, peak_time)
);
create index if not exists idx_lunar_peak on public.lunar_calendar_events (peak_time);
alter table public.lunar_calendar_events enable row level security;
drop policy if exists "lunar public read" on public.lunar_calendar_events;
create policy "lunar public read" on public.lunar_calendar_events
  for select using (true);

-- ── 灌入 swisseph 天文真值（2026-11 ~ 2027-12 · 29 事件）──
insert into public.lunar_calendar_events (event_type, zodiac_sign, peak_time) values
  ('new_moon',  'Scorpio',     '2026-11-09T07:00:00+00:00'),
  ('full_moon', 'Gemini',      '2026-11-24T14:54:00+00:00'),
  ('new_moon',  'Sagittarius', '2026-12-09T00:54:00+00:00'),
  ('full_moon', 'Cancer',      '2026-12-24T01:30:00+00:00'),
  ('new_moon',  'Capricorn',   '2027-01-07T20:23:00+00:00'),
  ('full_moon', 'Leo',         '2027-01-22T12:18:00+00:00'),
  ('new_moon',  'Aquarius',    '2027-02-06T15:54:00+00:00'),
  ('full_moon', 'Virgo',       '2027-02-20T23:23:00+00:00'),
  ('new_moon',  'Pisces',      '2027-03-08T09:30:00+00:00'),
  ('full_moon', 'Libra',       '2027-03-22T10:41:00+00:00'),
  ('new_moon',  'Aries',       '2027-04-06T23:53:00+00:00'),
  ('full_moon', 'Scorpio',     '2027-04-20T22:30:00+00:00'),
  ('new_moon',  'Taurus',      '2027-05-06T11:00:00+00:00'),
  ('full_moon', 'Scorpio',     '2027-05-20T11:00:00+00:00'),
  ('new_moon',  'Gemini',      '2027-06-04T19:41:00+00:00'),
  ('full_moon', 'Sagittarius', '2027-06-19T00:42:00+00:00'),
  ('new_moon',  'Cancer',      '2027-07-04T03:00:00+00:00'),
  ('full_moon', 'Capricorn',   '2027-07-18T15:41:00+00:00'),
  ('new_moon',  'Leo',         '2027-08-02T10:05:00+00:00'),
  ('full_moon', 'Aquarius',    '2027-08-17T07:30:00+00:00'),
  ('new_moon',  'Virgo',       '2027-08-31T17:41:00+00:00'),
  ('full_moon', 'Pisces',      '2027-09-15T23:06:00+00:00'),
  ('new_moon',  'Libra',       '2027-09-30T02:36:00+00:00'),
  ('full_moon', 'Aries',       '2027-10-15T13:48:00+00:00'),
  ('new_moon',  'Scorpio',     '2027-10-29T13:35:00+00:00'),
  ('full_moon', 'Taurus',      '2027-11-14T03:23:00+00:00'),
  ('new_moon',  'Sagittarius', '2027-11-28T03:23:00+00:00'),
  ('full_moon', 'Gemini',      '2027-12-13T16:06:00+00:00'),
  ('new_moon',  'Capricorn',   '2027-12-27T20:11:00+00:00')
on conflict (event_type, peak_time) do nothing;
