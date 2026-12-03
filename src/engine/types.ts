// 全局类型定义：客户画像、环节知识库、诊断结果

export type Platform = 'amazon' | 'tiktok' | 'temu' | 'shopee' | 'shopify' | 'walmart'
export type Region = 'us' | 'eu' | 'jp' | 'sea' | 'latam'
export type Category = '3c' | 'appliance' | 'home' | 'apparel' | 'outdoor' | 'pet' | 'beauty'
/** 精品 / 精铺 / 铺货 / 工贸一体 */
export type BizModel = 'boutique' | 'curated' | 'mass' | 'factory'
/** 履约方式：平台仓（FBA 类）/ 海外仓 / 混合 / 国内直发 */
export type Fulfillment = 'platform' | 'overseas' | 'mixed' | 'direct'
/** 订单 / 库存数据放在哪：SaaS ERP / 自研系统 / 表格 / 只在平台后台 */
export type DataStore = 'saasErp' | 'selfErp' | 'sheet' | 'platformOnly'
/** 数据能不能取出来：接口或数据库直连 / 部分可导出 / 只能手工导出 */
export type DataAccess = 'api' | 'export' | 'manual'
export type FinanceSystem = 'none' | 'sheet' | 'software' | 'erpModule'
/** ERP / SaaS 自带的功能（不写品牌，只写功能） */
export type SaasToolId = 'saasReplenish' | 'saasRecon' | 'saasListing' | 'saasProfit'
export type Role = 'ops' | 'ads' | 'design' | 'cs' | 'supply' | 'finance'
export type PainDomain = 'profit' | 'traffic' | 'listing' | 'supply' | 'service' | 'compliance' | 'finance' | 'org'
export type Pain =
  | 'profitUnclear'
  | 'lossSku'
  | 'multiCost'
  | 'adWaste'
  | 'budgetSplit'
  | 'slowLaunch'
  | 'creative'
  | 'stockout'
  | 'overstock'
  | 'poError'
  | 'csSlow'
  | 'returns'
  | 'ipRisk'
  | 'ruleChange'
  | 'feeOvercharge'
  | 'payoutMismatch'
  | 'fxLoss'
  | 'tacitKnowledge'
  | 'dataSilo'

/** 业务指标：用来算“业务损失减少”和“增收潜力” */
export type BizMetricId =
  | 'lossSkuShare'
  | 'lossDepth'
  | 'profitRecover'
  | 'adRate'
  | 'adWasteShare'
  | 'adRecover'
  | 'stockoutLoss'
  | 'stockoutRecover'
  | 'costRatio'
  | 'inventoryMonths'
  | 'overstockShare'
  | 'holdingCost'
  | 'overstockReduce'
  | 'poCostShare'
  | 'poErrorLoss'
  | 'poRecover'
  | 'csLoss'
  | 'csRecover'
  | 'complianceLoss'
  | 'complianceAvoid'
  | 'feeErrorRate'
  | 'feeRecover'
  | 'newProductShare'
  | 'launchUplift'
  | 'creativeShare'
  | 'creativeUplift'
  | 'hitRateUplift'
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
  /** 数据底座现状 */
  data: {
    orderStore: DataStore
    inventoryStore: DataStore
    access: DataAccess
    /** 有没有人负责指标口径（利润、费用怎么算） */
    metricOwner: boolean
    finance: FinanceSystem
  }
  /** 在用的系统名称，可选，只展示不参与计算 */
  systemNote?: string
  hasBI: boolean
  /** 在用的平台官方 AI 功能 */
  officialTools: OfficialToolId[]
  /** 在用的 ERP / SaaS 自带功能 */
  saasTools: SaasToolId[]
  /** 已经自研系统覆盖的环节 */
  selfBuilt: ProcessId[]
  /** 痛点及权重：1 = 有这个问题，2 = 最痛 */
  pains: Partial<Record<Pain, 1 | 2>>
  /** 客户自己说的痛点，按 1 档计入关联环节 */
  customPains: { text: string; processId: ProcessId }[]
  /** 客户填的实际业务指标，覆盖默认基准 */
  metrics: Partial<Record<BizMetricId, number>>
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

/** 环节的业务价值公式：每一项 = GMV × 各指标连乘 */
export interface BizValueDef {
  kind: 'loss' | 'upside'
  terms: { label: string; factors: BizMetricId[] }[]
  note: string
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
  /** internal = 依赖企业内部数据（成本、库存、账），数据底座差就难做 */
  dataDeps: { name: string; internal?: boolean }[]
  /** ERP / SaaS 自带功能能覆盖这个环节 */
  saasCoverage?: { tool: SaasToolId; feature: string }
  /** 没人管口径时可行性下调（利润、对账这类口径敏感环节） */
  needsMetricOwner?: boolean
  bizValue?: BizValueDef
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

export type Label = 'agent' | 'covered' | 'defer'
export type Quadrant = 'quickWin' | 'bigBet' | 'fillIn' | 'skip'
export type Mode = 'auto' | 'suggest' | 'covered' | 'defer'
export type CoverageSource = 'platform' | 'saas' | 'self' | 'none'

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
  /** 现有工具覆盖折扣（平台官方 / ERP 或 SaaS 自带 / 自研取最大） */
  coverage: Metric
  coverageSource: CoverageSource
  /** 人力节省（元/年）= 原始节省 × 痛点加权 × (1 − 覆盖折扣) */
  laborSaving: Metric
  /** 业务损失减少（元/年），计入总价值 */
  businessGain: Metric
  /** 增收潜力（元/年），推测性，不计入总价值 */
  upside: Metric
  /** 总价值 = 人力节省 + 业务损失减少 */
  totalValue: Metric
  feasibility: Metric
  riskDiscount: Metric
  /** 优先级指数 = 总价值(万元) × 可行性 × (1 − 风险折扣) */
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
    agentLabor: Metric
    agentBusiness: Metric
    agentTotal: Metric
    agentUpside: Metric
    coveredCount: number
    agentCount: number
    deferCount: number
  }
  thresholds: { value: number; difficulty: number }
  roadmap: RoadmapPhase[]
}
