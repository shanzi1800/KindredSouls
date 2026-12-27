// ── 核心类型定义 ──

/** 出生信息 */
export interface BirthInfo {
  year: number;
  month: number;
  day: number;
}

/** 四维度评分 */
export interface DimensionScore {
  love: number;          // 爱情（吸引力/激情）
  communication: number; // 沟通理解
  chemistry: number;      // 身心默契
  stability: number;     // 长期稳定
}

/** 单引擎计算结果 */
export interface EngineResult {
  score: number;       // 0-100 匹配分
  title: string | Record<string, string>;  // 如 "八字命理" 或 {zh:'八字命理',en:'...',...}
  summary: string;      // 1-2句解读文案
  detail: string;       // 详细解读（结果页展开用）
  meta?: string[];     // 结构化标签（供 AI prompt 注入）
  /** ✦ E179-刀一：只读真值分量（三引擎 score 公式零改动；供 deriveDimensions 三轨权重矩阵复用） */
  components?: Record<string, number>;
}

/** 三引擎 + AI 汇总结果 */
export interface CompatibilityResult {
  overall: number;          // 综合分 0-100
  engines: {
    bazi: EngineResult;
    zodiac: EngineResult;
    iching: EngineResult;
  };
  aiInsight: string;        // AI 情感建议（后期接入）
  luckyAspects: string[];   // 有利方面
  challengingAspects: string[]; // 需要注意的方面
  dimensions: DimensionScore;  // 四维度评分
  _d1?: string;
  _d2?: string;
  // 🌌 E40+：双人时空真值（可选采集；缺省 ⇒ 服务端如实降级为传统宏观合盘，绝不伪造）
  _t1?: string;
  _c1?: { key: string; tz: string; lat: number; lon: number } | null;
  _t2?: string;
  _c2?: { key: string; tz: string; lat: number; lon: number } | null;
}
