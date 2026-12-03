// 业务指标：算“业务损失减少”和“增收潜力”用。
// 全部是示例假设，可按客户实际调整；客户在第 2 步填了实际值就用实际值。
//
// 两类指标：
//   fact  = 客户的经营事实（广告费率、断货损失率……），客户最清楚，录入页直接问
//   lever = AI 能挽回 / 能提升的比例，是顾问的判断，放在“顾问假设”里
//
// 痛点档位只作用于带 pains 的“发生率”类指标：
//   客户没提这个痛点 → 基准 × 0.5（没说痛的按半档算）
//   有这个问题       → 基准 × 1
//   最痛             → 基准 × 1.5
// 客户填了实际值后不再乘档位。

import type { BizMetricId, Pain, PainDomain } from '../engine/types'

export interface BizMetricDef {
  id: BizMetricId
  label: string
  /** '%' 按比例参与连乘；'月' 换算成 ÷12 的年占比 */
  unit: '%' | '月'
  base: number
  domain: PainDomain
  kind: 'fact' | 'lever'
  /** 命中这些痛点时按档位放大基准 */
  pains?: Pain[]
  why: string
}

export const BIZ_METRICS: BizMetricDef[] = [
  // 利润
  { id: 'lossSkuShare', label: '亏损 SKU 销售额占比', unit: '%', base: 0.1, domain: 'profit', kind: 'fact', pains: ['profitUnclear', 'lossSku', 'multiCost'], why: '没有逐 SKU 真实利润时，常见 1 成销售额其实在亏钱（含头程、退货、广告分摊后）' },
  { id: 'lossDepth', label: '亏损 SKU 平均亏损率', unit: '%', base: 0.05, domain: 'profit', kind: 'fact', why: '亏损品多是小亏，按售价的 5% 计' },
  { id: 'profitRecover', label: 'AI 能挽回的亏损比例', unit: '%', base: 0.3, domain: 'profit', kind: 'lever', why: '日更利润表后能及时调价或停推，但砍品、改价要人拍板，取 3 成' },
  // 流量广告
  { id: 'adRate', label: '广告费占 GMV', unit: '%', base: 0.08, domain: 'traffic', kind: 'fact', why: '跨境卖家广告费率常见 5%–12%，取 8%' },
  { id: 'adWasteShare', label: '无效广告花费占比', unit: '%', base: 0.15, domain: 'traffic', kind: 'fact', pains: ['adWaste', 'budgetSplit'], why: '不出单的词、超保本 ACOS 的活动，常见占 15%' },
  { id: 'adRecover', label: 'AI 能挽回的无效花费', unit: '%', base: 0.2, domain: 'traffic', kind: 'lever', why: '官方自动出价已吃掉一部分，增量按 2 成计' },
  // 供应链库存
  { id: 'stockoutLoss', label: '断货损失占 GMV', unit: '%', base: 0.02, domain: 'supply', kind: 'fact', pains: ['stockout'], why: '断货期间丢的销量加恢复排名的广告投入，按 GMV 2%' },
  { id: 'stockoutRecover', label: 'AI 能避免的断货损失', unit: '%', base: 0.1, domain: 'supply', kind: 'lever', why: '补货建议更及时，但受生产和物流周期约束，取 1 成' },
  { id: 'costRatio', label: '货值占售价（成本率）', unit: '%', base: 0.45, domain: 'supply', kind: 'fact', why: '采购或出厂成本 + 头程，约售价的 45%' },
  { id: 'inventoryMonths', label: '平均库存月数', unit: '月', base: 3, domain: 'supply', kind: 'fact', why: '海外仓 + 在途，常见 3 个月销量' },
  { id: 'overstockShare', label: '滞销库存占比', unit: '%', base: 0.2, domain: 'supply', kind: 'fact', pains: ['overstock'], why: '库龄超 180 天的货常见占 2 成' },
  { id: 'holdingCost', label: '库存年持有成本率', unit: '%', base: 0.25, domain: 'supply', kind: 'fact', why: '仓储费、资金占用、清货折价合计约货值的 25% / 年' },
  { id: 'overstockReduce', label: 'AI 能压降的滞销', unit: '%', base: 0.3, domain: 'supply', kind: 'lever', why: '按销量预测少备货、早清货，取 3 成' },
  { id: 'poCostShare', label: '采购额占 GMV', unit: '%', base: 0.45, domain: 'supply', kind: 'fact', why: '与成本率同口径' },
  { id: 'poErrorLoss', label: '采购下单差错损失率', unit: '%', base: 0.005, domain: 'supply', kind: 'fact', pains: ['poError'], why: '数量、单价、MOQ、币种写错造成的损失，约采购额 0.5%' },
  { id: 'poRecover', label: 'AI 校验能拦住的差错', unit: '%', base: 0.4, domain: 'supply', kind: 'lever', why: '规则校验能拦大部分格式类差错，但谈价错不归 AI 管' },
  // 客服售后
  { id: 'csLoss', label: '退款与差评损失占 GMV', unit: '%', base: 0.015, domain: 'service', kind: 'fact', pains: ['csSlow', 'returns'], why: '超时回复、处理不当导致的退款、差评掉转化，约 GMV 1.5%' },
  { id: 'csRecover', label: 'AI 能挽回的部分', unit: '%', base: 0.1, domain: 'service', kind: 'lever', why: '24 小时内响应 + 统一售后话术，挽回 1 成' },
  // 合规
  { id: 'complianceLoss', label: '违规罚款与下架损失占 GMV', unit: '%', base: 0.003, domain: 'compliance', kind: 'fact', pains: ['ipRisk', 'ruleChange'], why: '下架期间丢的销量、罚款、申诉成本，约 GMV 0.3%' },
  { id: 'complianceAvoid', label: 'AI 能提前规避的部分', unit: '%', base: 0.3, domain: 'compliance', kind: 'lever', why: '上架前查禁限售词和认证、规则变动提醒，取 3 成' },
  // 财务
  { id: 'feeErrorRate', label: '平台多扣费与回款差异占 GMV', unit: '%', base: 0.003, domain: 'finance', kind: 'fact', pains: ['feeOvercharge', 'payoutMismatch', 'fxLoss'], why: '配送费错算、重复扣费、丢件未赔、汇损，约 GMV 0.3%' },
  { id: 'feeRecover', label: 'AI 对账能追回的部分', unit: '%', base: 0.5, domain: 'finance', kind: 'lever', why: '逐单比对后有凭证就能申诉，追回一半' },
  // 增收（推测性，不计入总价值）
  { id: 'newProductShare', label: '新品贡献 GMV 占比', unit: '%', base: 0.2, domain: 'listing', kind: 'fact', pains: ['slowLaunch'], why: '上新驱动型卖家新品贡献约 2 成' },
  { id: 'launchUplift', label: '上新提速带来的增量', unit: '%', base: 0.05, domain: 'listing', kind: 'lever', why: '早上架早出单，按新品销售额 5% 估' },
  { id: 'creativeShare', label: '素材驱动的销售占比', unit: '%', base: 0.3, domain: 'listing', kind: 'fact', pains: ['creative'], why: '视频和主图直接影响点击转化的销售，约 3 成' },
  { id: 'creativeUplift', label: '素材测试带来的转化提升', unit: '%', base: 0.03, domain: 'listing', kind: 'lever', why: '素材多了能做 A/B，转化提升 3%' },
  { id: 'hitRateUplift', label: '选品命中率提升带来的增量', unit: '%', base: 0.02, domain: 'profit', kind: 'lever', why: '按真实利润选品，少上亏钱款，按 GMV 2% 估' },
]

export const BIZ_METRIC_MAP = Object.fromEntries(BIZ_METRICS.map((m) => [m.id, m])) as Record<BizMetricId, BizMetricDef>

/** 指标显示：'%' 显示成百分数，'月' 原样 */
export const metricDisplay = (m: BizMetricDef, v: number) =>
  m.unit === '%' ? `${Math.round(v * 1000) / 10}%` : `${Math.round(v * 10) / 10} 个月`
