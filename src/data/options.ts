// 表单枚举与中文标签
import type {
  BizModel,
  Category,
  DataAccess,
  DataStore,
  FinanceSystem,
  Fulfillment,
  OfficialToolId,
  Pain,
  PainDomain,
  Platform,
  ProcessId,
  Region,
  Role,
  SaasToolId,
} from '../engine/types'

export const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'amazon', label: 'Amazon' },
  { id: 'tiktok', label: 'TikTok Shop' },
  { id: 'temu', label: 'Temu' },
  { id: 'shopee', label: 'Shopee' },
  { id: 'shopify', label: '独立站 Shopify' },
  { id: 'walmart', label: 'Walmart' },
]

export const REGIONS: { id: Region; label: string }[] = [
  { id: 'us', label: '美国' },
  { id: 'eu', label: '欧洲' },
  { id: 'jp', label: '日本' },
  { id: 'sea', label: '东南亚' },
  { id: 'latam', label: '拉美' },
]

export const CATEGORIES: { id: Category; label: string }[] = [
  { id: '3c', label: '3C 电子' },
  { id: 'appliance', label: '小家电' },
  { id: 'home', label: '家居' },
  { id: 'apparel', label: '服饰' },
  { id: 'outdoor', label: '户外' },
  { id: 'pet', label: '宠物' },
  { id: 'beauty', label: '美妆个护' },
]

export const MODELS: { id: BizModel; label: string; hint: string }[] = [
  { id: 'boutique', label: '精品', hint: '少 SKU、重研发和品牌，单品深度运营' },
  { id: 'curated', label: '精铺', hint: '中等 SKU，选品后小批量测款再放量' },
  { id: 'mass', label: '铺货', hint: '海量 SKU 跑量，靠上新速度和覆盖面' },
  { id: 'factory', label: '工贸一体', hint: '自有工厂，出厂价优势，链路长、口径复杂' },
]

export const FULFILLMENTS: { id: Fulfillment; label: string }[] = [
  { id: 'platform', label: '平台仓（FBA 类）' },
  { id: 'overseas', label: '第三方海外仓' },
  { id: 'mixed', label: '平台仓 + 海外仓混合' },
  { id: 'direct', label: '国内直发 / 平台全托管' },
]

/** 年 GMV 区间，mid 为区间中值（元），用于展示与方案上下文 */
export const GMV_BANDS: { id: string; label: string; mid: number }[] = [
  { id: 'lt10m', label: '1000 万以下', mid: 5_000_000 },
  { id: '10m-50m', label: '1000 万 – 5000 万', mid: 30_000_000 },
  { id: '50m-200m', label: '5000 万 – 2 亿', mid: 125_000_000 },
  { id: '200m-1b', label: '2 亿 – 10 亿', mid: 600_000_000 },
  { id: 'gt1b', label: '10 亿以上', mid: 1_500_000_000 },
]

/** 月订单量区间，mid 参与人时公式 */
export const ORDER_BANDS: { id: string; label: string; mid: number }[] = [
  { id: 'lt3k', label: '3000 单以下', mid: 1_500 },
  { id: '3k-10k', label: '3000 – 1 万单', mid: 6_500 },
  { id: '10k-50k', label: '1 万 – 5 万单', mid: 30_000 },
  { id: '50k-200k', label: '5 万 – 20 万单', mid: 125_000 },
  { id: 'gt200k', label: '20 万单以上', mid: 300_000 },
]

export const ROLES: { id: Role; label: string; defaultSalary: number }[] = [
  // 默认月薪为深圳/宁波/义乌一线岗位的示例中位数（含社保公积金单位部分前），可按客户实际调整
  { id: 'ops', label: '运营', defaultSalary: 12_000 },
  { id: 'ads', label: '广告', defaultSalary: 13_000 },
  { id: 'design', label: '美工/视频', defaultSalary: 10_000 },
  { id: 'cs', label: '客服', defaultSalary: 6_500 },
  { id: 'supply', label: '采购/供应链', defaultSalary: 9_000 },
  { id: 'finance', label: '财务', defaultSalary: 9_000 },
]

export const DATA_STORES: { id: DataStore; label: string; hint: string }[] = [
  { id: 'saasErp', label: 'SaaS ERP', hint: '买的跨境 ERP，字段相对规范' },
  { id: 'selfErp', label: '自研系统', hint: '自己的 ERP / 中台，口径贴合但要对接' },
  { id: 'sheet', label: '表格', hint: 'Excel / 在线表格，靠人维护' },
  { id: 'platformOnly', label: '只在平台后台', hint: '没有汇总，要用时各后台分别导' },
]

/** “订单___” 的说法：只在平台后台 / 在表格 */
export const storeWhere = (s: DataStore) => (s === 'platformOnly' ? '只在平台后台' : `在${DATA_STORES.find((x) => x.id === s)?.label ?? s}`)

export const DATA_ACCESS: { id: DataAccess; label: string }[] = [
  { id: 'api', label: '有接口或数据库直连' },
  { id: 'export', label: '能批量导出' },
  { id: 'manual', label: '只能手工导出、复制' },
]

export const FINANCE_SYSTEMS: { id: FinanceSystem; label: string }[] = [
  { id: 'none', label: '没有，外包记账' },
  { id: 'sheet', label: '表格' },
  { id: 'software', label: '财务软件' },
  { id: 'erpModule', label: 'ERP 财务模块' },
]

/** ERP / SaaS 自带功能：只写功能，不写品牌 */
export const SAAS_TOOLS: { id: SaasToolId; label: string; process: ProcessId }[] = [
  { id: 'saasListing', label: 'ERP 自带 AI 刊登 / 一键搬家', process: 'dataListing' },
  { id: 'saasProfit', label: 'ERP 自带利润报表', process: 'selection' },
  { id: 'saasReplenish', label: 'ERP 自带智能补货', process: 'inventory' },
  { id: 'saasRecon', label: 'ERP 自带自动对账', process: 'recon' },
]

export const OFFICIAL_TOOLS: { id: OfficialToolId; label: string; platform: Platform }[] = [
  { id: 'amzListing', label: 'Amazon 后台 AI 生成 Listing', platform: 'amazon' },
  { id: 'amzAds', label: 'Amazon 广告后台 AI 建活动 / 自动出价', platform: 'amazon' },
  { id: 'amzAssistant', label: 'Amazon 卖家后台 AI 助手（账户健康、库存建议）', platform: 'amazon' },
  { id: 'ttsAssistant', label: 'TikTok Shop 卖家中心 AI 助手', platform: 'tiktok' },
  { id: 'ttsAutoAds', label: 'TikTok Shop 全自动商品推广', platform: 'tiktok' },
  { id: 'ttsVideo', label: 'TikTok Shop 后台 AI 视频生成', platform: 'tiktok' },
  { id: 'temuManaged', label: 'Temu 全托管（平台负责运营与客服）', platform: 'temu' },
  { id: 'shopeeChat', label: 'Shopee 聊聊智能自动回复', platform: 'shopee' },
]

export const PAIN_DOMAINS: { id: PainDomain; label: string; hint: string }[] = [
  { id: 'profit', label: '利润', hint: '钱到底赚没赚' },
  { id: 'traffic', label: '流量广告', hint: '广告钱花得值不值' },
  { id: 'listing', label: '商品上新', hint: '上得快不快、素材够不够' },
  { id: 'supply', label: '供应链库存', hint: '货备得准不准' },
  { id: 'service', label: '客服售后', hint: '评分和退货' },
  { id: 'compliance', label: '合规风控', hint: '侵权、认证、规则变动' },
  { id: 'finance', label: '财务资金', hint: '平台扣费、回款、汇率' },
  { id: 'org', label: '组织协同', hint: '打法和数据在谁手里' },
]

export const PAINS: { id: Pain; label: string; domain: PainDomain }[] = [
  { id: 'profitUnclear', label: '利润算不清，月底才知道赚没赚', domain: 'profit' },
  { id: 'lossSku', label: '亏损 SKU 发现得晚', domain: 'profit' },
  { id: 'multiCost', label: '多套成本口径（出厂价 / 内部结算价）', domain: 'profit' },
  { id: 'adWaste', label: '广告空烧，ACOS 降不下来', domain: 'traffic' },
  { id: 'budgetSplit', label: '多平台预算分配凭感觉', domain: 'traffic' },
  { id: 'slowLaunch', label: '上新慢，跨平台搬运靠人', domain: 'listing' },
  { id: 'creative', label: '素材产能不够', domain: 'listing' },
  { id: 'stockout', label: '断货掉排名', domain: 'supply' },
  { id: 'overstock', label: '压货滞销，长期仓储费高', domain: 'supply' },
  { id: 'poError', label: '采购下单出错（数量、单价、MOQ）', domain: 'supply' },
  { id: 'csSlow', label: '客服响应慢，影响店铺评分', domain: 'service' },
  { id: 'returns', label: '退货率高、差评多', domain: 'service' },
  { id: 'ipRisk', label: '侵权、认证风险', domain: 'compliance' },
  { id: 'ruleChange', label: '平台规则变动跟不上', domain: 'compliance' },
  { id: 'feeOvercharge', label: '平台多扣费没人核', domain: 'finance' },
  { id: 'payoutMismatch', label: '回款对不上', domain: 'finance' },
  { id: 'fxLoss', label: '汇率损失', domain: 'finance' },
  { id: 'tacitKnowledge', label: '打法在老员工脑子里，走一个人掉一块', domain: 'org' },
  { id: 'dataSilo', label: '数据散在多个后台，靠表格传', domain: 'org' },
]

export const label = <T extends string>(list: { id: T; label: string }[], id: T) =>
  list.find((x) => x.id === id)?.label ?? id

export const RISK_LABEL = { low: '低', mid: '中', high: '高' } as const
export const COVERAGE_LABEL = { none: '无', partial: '部分', major: '大部分' } as const
export const COVERAGE_SOURCE_LABEL = { platform: '平台官方工具', saas: 'ERP / SaaS 自带功能', self: '自研系统', none: '无' } as const
