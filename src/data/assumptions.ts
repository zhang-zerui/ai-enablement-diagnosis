// 评分引擎的所有基准系数。示例假设，可按客户实际调整。
// 每个默认值后面写了取值理由；假设面板会读这里的 meta 渲染成可编辑表格。

export interface Assumptions {
  /** 月工作小时数，用来把月薪换成时薪 */
  hoursPerMonth: number
  /** 一年按多少周计 */
  weeksPerYear: number
  /** 每人每周工作小时，用于人时封顶 */
  hoursPerWeekPerHead: number
  /** 岗位无专职时，由运营兼岗承担的工时比例 */
  fallbackShare: number
  /** AI 替代比例在区间里取的位置：0 = 下限，0.5 = 中值，1 = 上限 */
  aiRatioPosition: number
  /** 每命中 1 份痛点权重，价值上调多少 */
  painBoostPerWeight: number
  /** 痛点加权封顶倍数 */
  painBoostCap: number
  /** 依赖 ERP 数据但客户无 ERP 时的可行性系数 */
  noErpFactor: number
  /** 有 BI 时可行性加分 */
  biBonus: number
  /** 跨平台环节：每多 1 个平台，可行性扣多少 */
  platformPenalty: number
  /** 跨平台惩罚的下限 */
  platformFloor: number
  riskLow: number
  riskMid: number
  riskHigh: number
  coverageNone: number
  coveragePartial: number
  coverageMajor: number
  /** 客户已在用对应官方工具，覆盖折扣再加多少 */
  usingOfficialBonus: number
  /** 官方覆盖折扣达到多少，标为“用官方工具” */
  officialThreshold: number
  /** 优先级前几名可标为“建议自建 Agent” */
  agentTopN: number
  /** 标为自建 Agent 的最低可行性 */
  agentMinFeasibility: number
  /** 无 ERP 时依赖 ERP 的环节，上线周期额外加几周 */
  noErpExtraWeeks: number
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  hoursPerMonth: 174, // 21.75 个法定计薪日 × 8 小时
  weeksPerYear: 52,
  hoursPerWeekPerHead: 40, // 标准工时；跨境普遍加班，取 40 是保守口径，避免高估节省
  fallbackShare: 0.1, // 小团队没有专职财务/采购时，这部分活由运营或老板兼着做，按 10% 工时计
  aiRatioPosition: 0.5, // 售前报价取区间中值，既不吹也不压
  painBoostPerWeight: 0.2, // 客户勾选的痛点 = 老板愿意付费的地方，每份权重 +20%
  painBoostCap: 1.6, // 最多上调 60%，防止痛点勾得多就把小环节顶到第一
  noErpFactor: 0.7, // 无 ERP 意味着要先从各平台后台导数，数据底座要补，落地难度明显上升
  biBonus: 0.05, // 有 BI 说明指标口径有人管，小幅加分
  platformPenalty: 0.08, // 每多 1 个平台多一套字段、费用口径和接口，打通工作量递增
  platformFloor: 0.6, // 平台再多也是同类问题，惩罚有下限
  riskLow: 0,
  riskMid: 0.15,
  riskHigh: 0.3, // 资损高的环节（改价、预算、采购）第一阶段只建议 AI 出建议 + 人审批
  coverageNone: 0,
  coveragePartial: 0.3,
  coverageMajor: 0.7, // 官方已大部分覆盖且免费，自建增量价值只剩 30%
  usingOfficialBonus: 0.1, // 客户已经在用官方工具，说明这块已经吃到一部分红利
  officialThreshold: 0.6,
  agentTopN: 4, // 售前方案聚焦 3-4 个环节，再多客户接不住
  agentMinFeasibility: 0.6,
  noErpExtraWeeks: 2, // 无 ERP 先花两周搭数据底座（多后台导数 + 字段归一）
}

export interface AssumptionMeta {
  key: keyof Assumptions
  label: string
  group: '工时与薪资' | '价值加权' | '可行性' | '风险与官方覆盖' | '标签规则'
  step: number
  min: number
  max: number
  why: string
}

export const ASSUMPTION_META: AssumptionMeta[] = [
  { key: 'hoursPerMonth', label: '月计薪小时', group: '工时与薪资', step: 1, min: 100, max: 300, why: '21.75 天 × 8 小时' },
  { key: 'weeksPerYear', label: '年计周数', group: '工时与薪资', step: 1, min: 40, max: 52, why: '按全年 52 周' },
  { key: 'hoursPerWeekPerHead', label: '人均周工时', group: '工时与薪资', step: 1, min: 20, max: 72, why: '取标准 40h，保守口径' },
  { key: 'fallbackShare', label: '无专职时兼岗比例', group: '工时与薪资', step: 0.05, min: 0, max: 0.5, why: '小团队由运营/老板兼着做' },
  { key: 'aiRatioPosition', label: 'AI 替代比例取值位置', group: '价值加权', step: 0.1, min: 0, max: 1, why: '0 下限 / 0.5 中值 / 1 上限' },
  { key: 'painBoostPerWeight', label: '每份痛点权重上调', group: '价值加权', step: 0.05, min: 0, max: 1, why: '痛点 = 老板愿意付费的地方' },
  { key: 'painBoostCap', label: '痛点加权封顶', group: '价值加权', step: 0.1, min: 1, max: 3, why: '防止小环节被痛点顶到第一' },
  { key: 'noErpFactor', label: '无 ERP 可行性系数', group: '可行性', step: 0.05, min: 0.3, max: 1, why: '要先补数据底座' },
  { key: 'biBonus', label: '有 BI 加分', group: '可行性', step: 0.01, min: 0, max: 0.2, why: '指标口径有人管' },
  { key: 'platformPenalty', label: '每多 1 平台扣分', group: '可行性', step: 0.01, min: 0, max: 0.2, why: '多一套字段和接口' },
  { key: 'platformFloor', label: '跨平台惩罚下限', group: '可行性', step: 0.05, min: 0.3, max: 1, why: '同类问题，难度有上限' },
  { key: 'riskLow', label: '低资损风险折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.9, why: '只读类环节' },
  { key: 'riskMid', label: '中资损风险折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.9, why: '会对外回复或影响定价判断' },
  { key: 'riskHigh', label: '高资损风险折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.9, why: '直接动钱：改价、预算、采购' },
  { key: 'coverageNone', label: '官方无覆盖折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.9, why: '官方没做，全部是增量' },
  { key: 'coveragePartial', label: '官方部分覆盖折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.9, why: '官方做了单平台的一部分' },
  { key: 'coverageMajor', label: '官方大部分覆盖折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.95, why: '官方免费且够用，别重复建设' },
  { key: 'usingOfficialBonus', label: '已在用官方工具加折扣', group: '风险与官方覆盖', step: 0.05, min: 0, max: 0.3, why: '红利已被吃掉一部分' },
  { key: 'officialThreshold', label: '“用官方工具”阈值', group: '标签规则', step: 0.05, min: 0.3, max: 0.95, why: '覆盖折扣达到即建议直接用官方' },
  { key: 'agentTopN', label: '自建 Agent 名额', group: '标签规则', step: 1, min: 1, max: 10, why: '售前聚焦 3-4 个环节' },
  { key: 'agentMinFeasibility', label: '自建 Agent 最低可行性', group: '标签规则', step: 0.05, min: 0, max: 1, why: '数据不就绪先暂缓' },
  { key: 'noErpExtraWeeks', label: '无 ERP 上线额外周数', group: '标签规则', step: 1, min: 0, max: 8, why: '先搭数据底座' },
]
