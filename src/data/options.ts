// 表单枚举与中文标签
import type {
  BizModel,
  Category,
  Erp,
  Fulfillment,
  OfficialToolId,
  Pain,
  Platform,
  Region,
  Role,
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

export const ERPS: { id: Erp; label: string }[] = [
  { id: 'lingxing', label: '领星' },
  { id: 'jijia', label: '积加' },
  { id: 'mabang', label: '马帮' },
  { id: 'dianxiaomi', label: '店小秘' },
  { id: 'none', label: '无 ERP' },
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

export const PAINS: { id: Pain; label: string }[] = [
  { id: 'profit', label: '利润算不清' },
  { id: 'adWaste', label: '广告浪费' },
  { id: 'stock', label: '断货 / 压货' },
  { id: 'creative', label: '素材产能不够' },
  { id: 'cs', label: '客服响应慢' },
  { id: 'compliance', label: '合规 / 违规扣分' },
  { id: 'recon', label: '对账耗时' },
  { id: 'dataSilo', label: '数据分散在多个后台' },
]

export const label = <T extends string>(list: { id: T; label: string }[], id: T) =>
  list.find((x) => x.id === id)?.label ?? id

export const RISK_LABEL = { low: '低', mid: '中', high: '高' } as const
export const COVERAGE_LABEL = { none: '无', partial: '部分', major: '大部分' } as const
