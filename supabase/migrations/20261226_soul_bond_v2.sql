-- ═══════════════════════════════════════════════════════════════════════════
-- KindredSouls · E175 灵犀默契 2.0 一期地基 —— 双轨账本幂等建表 DDL
-- 日期: 2026-12-26
-- 军令: 9 级 999 分制 × 90 天连签防刷双轨账本 × 云端落库 × 轻量契约小卡
-- 🔴 铁律: 本文件须由主公在 Supabase SQL Editor 手工执行；Railway 启动链不自动跑 DDL。
--    未执行时后端读取/写入捕获缺表错误并优雅降级（不抛 500、不阻断聊天）。
--    RLS 只授予本人只读；所有写入强制收拢至后端 service_key 接口（防作弊）。
-- ═══════════════════════════════════════════════════════════════════════════

CREATE TABLE IF NOT EXISTS soul_bond_ledgers (
  user_id               UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,

  -- 默契轨：0–999 封顶、只升不降，决定 Lv.1–Lv.9 羁绊称号，永不因 2.0 消费扣减
  bond_xp               INT         NOT NULL DEFAULT 0 CHECK (bond_xp BETWEEN 0 AND 999),
  -- 积分轨：无上限，每日互动与里程碑 1:1 同步入账，满 999 后继续累增（2.0 抽奖/皮肤兑换用）
  star_points           BIGINT      NOT NULL DEFAULT 0 CHECK (star_points >= 0),
  level                 SMALLINT    NOT NULL DEFAULT 1 CHECK (level BETWEEN 1 AND 9),

  -- 连签与断签护栏
  streak_days           INT         NOT NULL DEFAULT 0,
  longest_streak        INT         NOT NULL DEFAULT 0,
  last_active_date      TEXT,
  daily_date            TEXT,
  daily_checkin_done    BOOLEAN     NOT NULL DEFAULT false,
  daily_chat_xp         INT         NOT NULL DEFAULT 0,
  daily_streak_bonus_done BOOLEAN   NOT NULL DEFAULT false,
  claimed_milestones    JSONB       NOT NULL DEFAULT '[]'::jsonb,

  -- 月度星轨护盾（自然月 YYYY-MM 核算，免费每月 1 张 / 有效订阅每月 3 张）
  shield_month          TEXT,
  shields_used          INT         NOT NULL DEFAULT 0,

  -- 旧版 ks_soul_bond_state（0–100）幂等单向合并标记，绝不重复叠加
  legacy_migrated       BOOLEAN     NOT NULL DEFAULT false,
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── RLS：前端认证用户仅可读取本人账本，写入一律走后端 service_key ──
ALTER TABLE soul_bond_ledgers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users_read_own_soul_bond_ledger" ON soul_bond_ledgers;
CREATE POLICY "users_read_own_soul_bond_ledger" ON soul_bond_ledgers
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 说明：刻意不建 INSERT / UPDATE / DELETE / FOR ALL 策略，
--       所有账本跃迁由 lib/soulBondV2.js 经 service_key 幂等 upsert 完成。
