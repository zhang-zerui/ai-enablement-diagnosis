// 全局类型定义：客户画像、环节知识库、诊断结果

export type Platform = 'amazon' | 'tiktok' | 'temu' | 'shopee' | 'shopify' | 'walmart'
export type Region = 'us' | 'eu' | 'jp' | 'sea' | 'latam'
export type Category = '3c' | 'appliance' | 'home' | 'apparel' | 'outdoor' | 'pet' | 'beauty'
/** 精品 / 精铺 / 铺货 / 工贸一体 */
export type BizModel = 'boutique' | 'curated' | 'mass' | 'factory'
/** 履约方式：平台仓（FBA 类）/ 海外仓 / 混合 / 国内直发 */
export type Fulfillment = 'platform' | 'overseas' | 'mixed' | 'direct'
export type Erp = 'lingxing' | 'jijia' | 'mabang' | 'dianxiaomi' | 'none'
export type Role = 'ops' | 'ads' | 'design' | 'cs' | 'supply' | 'finance'
export type Pain =
  | 'profit'
  | 'adWaste'
  | 'stock'
  | 'creative'
  | 'cs'
  | 'compliance'
  | 'recon'
  | 'dataSilo'
export type OfficialToolId =
  | 'amzListing'
  | 'amzAds'
  | 'amzAssistant'
  | 'ttsAssistant'
  | 'ttsAutoAds'
  | 'ttsVideo'
  | 'temuManaged'
  | 'shopeeChat'

export type ProcessId =
  | 'rules'
  | 'dataListing'
  | 'selection'
  | 'creative'
  | 'ads'
  | 'po'
  | 'review'
  | 'cs'
  | 'inventory'
  | 'recon'

export type RiskLevel = 'low' | 'mid' | 'high'
export type CoverageLevel = 'none' | 'partial' | 'major'

/** 客户画像（表单录入） */
export interface Profile {
  name: string
  platforms: Platform[]
  regions: Region[]
  category: Category
  model: BizModel
  fulfillment: Fulfillment
  gmvBand: string
  skuCount: number
  ordersBand: string
  team: Record<Role, number>
  /** 各岗位人均月薪（元） */
  salary: Record<Role, number>
  erp: Erp
  hasBI: boolean
  officialTools: OfficialToolId[]
  /** 痛点及权重：1 = 有这个问题，2 = 最痛 */
  pains: Partial<Record<Pain, 1 | 2>>
}

/** 每周人时公式中的变量 */
export type HoursVar =
  | 'sku'
  | 'orders'
  | 'platforms'
  | 'regions'
  | 'pxr'
  | 'skuXplatforms'
  | 'adPlatforms'
  | 'videoPlatforms'

export interface HoursTerm {
  v: HoursVar
  coef: number
  /** 系数取值理由 */
  why: string
}

export interface PlatformCoverage {
  level: CoverageLevel
  /** 具体是哪个官方功能覆盖的 */
  feature: string
  /** 客户勾选“已在用”的官方工具 id，命中则额外加折扣 */
  tool?: OfficialToolId
}

/** 环节知识库条目 */
export interface ProcessDef {
  id: ProcessId
  /** 在流程链上的序号（1-10） */
  order: number
  name: string
  short: string
  /** 来自 ecom-agent-skills 7 阶段，还是本项目补充 */
  source: 'skills' | 'added'
  description: string
  /** 主要承担岗位 */
  role: Role
  /** 该环节占这个岗位工时的上限比例，用于人时封顶 */
  roleShare: number
  weeklyHoursFormula: {
    base: number
    terms: HoursTerm[]
    modelMultiplier: Record<BizModel, number>
    fulfillmentMultiplier?: Partial<Record<Fulfillment, number>>
    note: string
  }
  /** AI 可替代比例区间，按经营模式区分 */
  aiReplaceRatio: Record<BizModel, [number, number]>
  aiRatioWhy: string
  officialCoverage: {
    byPlatform: Partial<Record<Platform, PlatformCoverage>>
    summary: string
  }
  lossRisk: { level: RiskLevel; source: string }
  humanGate: string[]
  dataDeps: { name: string; needsErp?: boolean }[]
  /** 是否需要跨平台/跨系统打通（平台越多越难） */
  crossPlatform: boolean
  /** 技术成熟度带来的基础可行性 */
  baseFeasibility: number
  deliverable: { form: string; skill: string; isNew: boolean }
  painTags: Pain[]
  /** 预计上线周期（周），基础值 */
  launchWeeks: number
  /** 验收指标模板，{ratio} 会替换为本环节 AI 替代比例 */
  kpi: string
}

/** 计算过程中的一步 */
export interface Step {
  label: string
  formula: string
  /** 代入值后的式子 */
  detail: string
  value: number
  unit: string
}

export interface Metric {
  value: number
  unit: string
  steps: Step[]
}

export type Label = 'agent' | 'official' | 'defer'
export type Quadrant = 'quickWin' | 'bigBet' | 'fillIn' | 'skip'
export type Mode = 'auto' | 'suggest' | 'official' | 'defer'

export interface ProcessResult {
  id: ProcessId
  name: string
  order: number
  role: Role
  weeklyHours: Metric
  aiRatio: Metric
  hourlyWage: Metric
  rawSaving: Metric
  painMultiplier: Metric
  officialDiscount: Metric
  /** 自建增量年节省（元/年）= 原始节省 × 痛点加权 × (1 − 官方覆盖折扣) */
  annualSaving: Metric
  feasibility: Metric
  riskDiscount: Metric
  /** 优先级指数 = 自建增量年节省(万元) × 可行性 × (1 − 风险折扣) */
  priority: Metric
  difficulty: Metric
  launchWeeks: Metric
  rank: number
  label: Label
  quadrant: Quadrant
  mode: Mode
  humanGates: string[]
  hitPains: Pain[]
}

export interface RoadmapPhase {
  key: 'quick' | 'data' | 'agent'
  title: string
  days: string
  goal: string
  items: { processId?: ProcessId; name: string; deliverable: string; kpi: string }[]
}

export interface DiagnosisResult {
  processes: ProcessResult[]
  /** 按优先级从高到低的环节 id */
  ranking: ProcessId[]
  top3: ProcessId[]
  totals: {
    agentSaving: Metric
    officialCount: number
    agentCount: number
    deferCount: number
  }
  thresholds: { value: number; difficulty: number }
  roadmap: RoadmapPhase[]
}
