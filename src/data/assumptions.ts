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
  /** 数据存放位置得分：SaaS ERP / 自研系统 / 表格 / 只在平台后台 */
  storeSaasErp: number
  storeSelfErp: number
  storeSheet: number
  storePlatformOnly: number
  /** 取数方式得分：接口 / 导出 / 手工 */
  accessApi: number
  accessExport: number
  accessManual: number
  /** 没人管口径时，口径敏感环节可行性扣多少 */
  noOwnerPenalty: number
  /** 财务只有表格或没有系统时，对账环节可行性系数 */
  weakFinanceFactor: number
  /** 痛点档位对业务指标的放大：没提 / 有 / 最痛 */
  painLevel0: number
  painLevel1: number
  painLevel2: number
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
  /** ERP / SaaS 自带功能已在用时的覆盖折扣 */
  saasCoverage: number
  /** 自研系统已覆盖时的覆盖折扣 */
  selfCoverage: number
  /** 覆盖折扣达到多少，标为“用现有工具” */
  coveredThreshold: number
  /** 优先级前几名可标为“建议自建 Agent” */
  agentTopN: number
  /** 标为自建 Agent 的最低可行性 */
  agentMinFeasibility: number
  /** 内部数据在表格或只在后台时，上线周期额外加几周 */
  weakStoreExtraWeeks: number
  /** 只能手工取数时，上线周期额外加几周 */
  manualExtraWeeks: number
}

export const DEFAULT_ASSUMPTIONS: Assumptions = {
  hoursPerMonth: 174, // 21.75 个法定计薪日 × 8 小时
  weeksPerYear: 52,
  hoursPerWeekPerHead: 40, // 标准工时；跨境普遍加班，取 40 是保守口径，避免高估节省
  fallbackShare: 0.1, // 小团队没有专职财务/采购时，这部分活由运营或老板兼着做，按 10% 工时计
  aiRatioPosition: 0.5, // 售前报价取区间中值，既不吹也不压
  painBoostPerWeight: 0.2, // 客户勾选的痛点 = 老板愿意付费的地方，每份权重 +20%
  painBoostCap: 1.6, // 最多上调 60%，防止痛点勾得多就把小环节顶到第一
  storeSaasErp: 1, // 字段规范、有现成接口
  storeSelfErp: 0.95, // 口径贴合企业，但接口要自己的技术配合
  storeSheet: 0.75, // 表格靠人维护，格式常变，要先固定模板
  storePlatformOnly: 0.65, // 没有汇总层，要先从各后台定时导数、统一 SKU 主键
  accessApi: 1,
  accessExport: 0.9, // 能批量导出，可以定时任务自动化
  accessManual: 0.8, // 只能手工导，第一步先解决取数
  noOwnerPenalty: 0.1, // 利润、对账没人定口径，AI 算得再快也没人认
  weakFinanceFactor: 0.9, // 财务只有表格时，企业侧的账要先规整
  painLevel0: 0.5, // 客户没提这个痛点，按行业基准的半档算
  painLevel1: 1,
  painLevel2: 1.5, // 老板说最痛，通常意味着损失高于行业平均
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
  saasCoverage: 0.6, // 已付费的 ERP 功能先用起来，达到“用现有工具”阈值
  selfCoverage: 0.7, // 自研系统已覆盖，再建 Agent 只做增强
  coveredThreshold: 0.6,
  agentTopN: 4, // 售前方案聚焦 3-4 个环节，再多客户接不住
  agentMinFeasibility: 0.5, // 可行性过半就能做，数据短板放进第二阶段补
  weakStoreExtraWeeks: 2, // 先花两周搭数据底座（多后台导数 + 字段归一）
  manualExtraWeeks: 1, // 先把手工导数改成定时导出
}

export interface AssumptionMeta {
  key: keyof Assumptions
  label: string
  group: '工时与薪资' | '价值加权' | '数据底座与可行性' | '风险与现有工具覆盖' | '标签规则'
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
  { key: 'painLevel0', label: '痛点没提：指标档位', group: '价值加权', step: 0.1, min: 0, max: 1, why: '没说痛的按半档算' },
  { key: 'painLevel2', label: '最痛：指标档位', group: '价值加权', step: 0.1, min: 1, max: 3, why: '最痛通常高于行业平均' },
  { key: 'storeSaasErp', label: '数据在 SaaS ERP', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '字段规范、有接口' },
  { key: 'storeSelfErp', label: '数据在自研系统', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '口径贴合，接口要配合' },
  { key: 'storeSheet', label: '数据在表格', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '要先固定模板' },
  { key: 'storePlatformOnly', label: '数据只在平台后台', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '要先搭汇总层' },
  { key: 'accessExport', label: '取数：批量导出', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '可定时自动化' },
  { key: 'accessManual', label: '取数：只能手工', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '先解决取数' },
  { key: 'noOwnerPenalty', label: '没人管口径扣分', group: '数据底座与可行性', step: 0.05, min: 0, max: 0.5, why: '口径没人认，算了也白算' },
  { key: 'weakFinanceFactor', label: '财务只有表格时对账系数', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '企业侧账要先规整' },
  { key: 'biBonus', label: '有 BI 加分', group: '数据底座与可行性', step: 0.01, min: 0, max: 0.2, why: '指标口径有人管' },
  { key: 'platformPenalty', label: '每多 1 平台扣分', group: '数据底座与可行性', step: 0.01, min: 0, max: 0.2, why: '多一套字段和接口' },
  { key: 'platformFloor', label: '跨平台惩罚下限', group: '数据底座与可行性', step: 0.05, min: 0.3, max: 1, why: '同类问题，难度有上限' },
  { key: 'riskLow', label: '低资损风险折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.9, why: '只读类环节' },
  { key: 'riskMid', label: '中资损风险折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.9, why: '会对外回复或影响定价判断' },
  { key: 'riskHigh', label: '高资损风险折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.9, why: '直接动钱：改价、预算、采购' },
  { key: 'coverageNone', label: '官方无覆盖折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.9, why: '官方没做，全部是增量' },
  { key: 'coveragePartial', label: '官方部分覆盖折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.9, why: '官方做了单平台的一部分' },
  { key: 'saasCoverage', label: 'ERP / SaaS 自带功能覆盖折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.95, why: '已付费的功能先用起来' },
  { key: 'selfCoverage', label: '自研已覆盖折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.95, why: '再建只做增强' },
  { key: 'coverageMajor', label: '官方大部分覆盖折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.95, why: '官方免费且够用，别重复建设' },
  { key: 'usingOfficialBonus', label: '已在用官方工具加折扣', group: '风险与现有工具覆盖', step: 0.05, min: 0, max: 0.3, why: '红利已被吃掉一部分' },
  { key: 'coveredThreshold', label: '“用现有工具”阈值', group: '标签规则', step: 0.05, min: 0.3, max: 0.95, why: '覆盖折扣达到即建议先用现有工具' },
  { key: 'agentTopN', label: '自建 Agent 名额', group: '标签规则', step: 1, min: 1, max: 10, why: '售前聚焦 3-4 个环节' },
  { key: 'agentMinFeasibility', label: '自建 Agent 最低可行性', group: '标签规则', step: 0.05, min: 0, max: 1, why: '数据不就绪先暂缓' },
  { key: 'weakStoreExtraWeeks', label: '数据在表格/后台时额外周数', group: '标签规则', step: 1, min: 0, max: 8, why: '先搭数据底座' },
  { key: 'manualExtraWeeks', label: '手工取数额外周数', group: '标签规则', step: 1, min: 0, max: 8, why: '先改成定时导出' },
]
