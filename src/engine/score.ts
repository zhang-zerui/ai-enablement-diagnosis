// 评分引擎：纯函数。同样的画像 + 同样的系数 → 同样的分数和金额。
// 每个输出数字都带 steps，界面可以逐项展开“计算过程”。

import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions'
import { BIZ_METRIC_MAP, metricDisplay } from '../data/businessMetrics'
import {
  COVERAGE_LABEL,
  COVERAGE_SOURCE_LABEL,
  DATA_ACCESS,
  DATA_STORES,
  GMV_BANDS,
  ORDER_BANDS,
  PLATFORMS,
  RISK_LABEL,
  ROLES,
  label,
} from '../data/options'
import { PROCESSES } from '../data/processes'
import { buildRoadmap } from './roadmap'
import { pct, round, wan } from './format'
import type {
  BizMetricId,
  CoverageSource,
  DiagnosisResult,
  HoursVar,
  Label,
  Metric,
  Mode,
  Pain,
  ProcessDef,
  ProcessResult,
  Profile,
  Quadrant,
  Step,
} from './types'

const VAR_LABEL: Record<HoursVar, string> = {
  sku: 'SKU 数',
  orders: '月订单量',
  platforms: '平台数',
  regions: '站点数',
  pxr: '平台数×站点数',
  skuXplatforms: 'SKU 数×平台数',
  adPlatforms: '投广告平台数',
  videoPlatforms: '视频驱动渠道数',
}

const safe = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0)

export function profileVars(p: Profile): Record<HoursVar, number> {
  const sku = safe(p.skuCount)
  const platforms = p.platforms.length
  const regions = p.regions.length
  const orders = ORDER_BANDS.find((b) => b.id === p.ordersBand)?.mid ?? 0
  const videoPlatforms = p.platforms.filter((x) => x === 'tiktok' || x === 'shopify').length
  return {
    sku,
    orders,
    platforms,
    regions,
    pxr: platforms * regions,
    skuXplatforms: sku * platforms,
    adPlatforms: platforms,
    videoPlatforms,
  }
}

const step = (label: string, formula: string, detail: string, value: number, unit: string): Step => ({
  label,
  formula,
  detail,
  value,
  unit,
})

const metric = (value: number, unit: string, steps: Step[]): Metric => ({ value, unit, steps })

function median(xs: number[]) {
  if (xs.length === 0) return 0
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** 业务指标取值：客户填了用客户的；没填用基准 × 痛点档位 */
export function metricValue(id: BizMetricId, p: Profile, a: Assumptions) {
  const def = BIZ_METRIC_MAP[id]
  const given = p.metrics?.[id]
  if (given !== undefined && Number.isFinite(given) && given >= 0) {
    return { value: given, source: '客户实际值', scale: 1 }
  }
  if (!def.pains?.length) return { value: def.base, source: '行业基准', scale: 1 }
  const level = Math.max(0, ...def.pains.map((x) => p.pains[x] ?? 0))
  const scale = level === 2 ? a.painLevel2 : level === 1 ? a.painLevel1 : a.painLevel0
  const tag = level === 2 ? '最痛' : level === 1 ? '有这个问题' : '没提'
  return { value: def.base * scale, source: `基准 × 痛点档位（${tag} ×${scale}）`, scale }
}

export const gmvOf = (p: Profile) => GMV_BANDS.find((b) => b.id === p.gmvBand)?.mid ?? 0

/** 数据就绪度 = 存放位置分（订单、库存取平均）× 取数分 */
export function dataReadiness(p: Profile, a: Assumptions) {
  const storeScore = { saasErp: a.storeSaasErp, selfErp: a.storeSelfErp, sheet: a.storeSheet, platformOnly: a.storePlatformOnly }
  const accessScore = { api: a.accessApi, export: a.accessExport, manual: a.accessManual }
  const so = storeScore[p.data.orderStore]
  const si = storeScore[p.data.inventoryStore]
  const ac = accessScore[p.data.access]
  const store = (so + si) / 2
  return {
    value: store * ac,
    detail: `(${label(DATA_STORES, p.data.orderStore)} ${so} + ${label(DATA_STORES, p.data.inventoryStore)} ${si}) ÷ 2 × ${label(DATA_ACCESS, p.data.access)} ${ac}`,
  }
}

const isWeakStore = (p: Profile) =>
  ['sheet', 'platformOnly'].includes(p.data.orderStore) || ['sheet', 'platformOnly'].includes(p.data.inventoryStore)

/** 单个环节的基础计算（不含排序相关的标签） */
function scoreProcess(def: ProcessDef, p: Profile, a: Assumptions) {
  const vars = profileVars(p)
  const roleLabel = label(ROLES, def.role)
  const roleCount = safe(p.team[def.role])
  const opsCount = safe(p.team.ops)

  // ① 每周人时 = (基础 + Σ系数×变量) × 经营模式系数 × 履约系数，再按岗位人数封顶
  const f = def.weeklyHoursFormula
  const termsSum = f.terms.reduce((s, t) => s + t.coef * vars[t.v], 0)
  const modelMul = f.modelMultiplier[p.model] ?? 1
  const fulMul = f.fulfillmentMultiplier?.[p.fulfillment] ?? 1
  const rawHours = (f.base + termsSum) * modelMul * fulMul
  const termsFormula = f.terms.map((t) => `${t.coef}×${VAR_LABEL[t.v]}`).join(' + ')
  const termsDetail = f.terms.map((t) => `${t.coef}×${round(vars[t.v], 0)}`).join(' + ')
  const capHours =
    roleCount > 0
      ? roleCount * a.hoursPerWeekPerHead * def.roleShare
      : opsCount * a.hoursPerWeekPerHead * a.fallbackShare
  const hours = Math.min(rawHours, capHours)
  const weeklyHours = metric(hours, '小时/周', [
    step(
      '公式估算',
      `(${f.base} + ${termsFormula}) × 经营模式系数 × 履约系数`,
      `(${f.base} + ${termsDetail}) × ${modelMul} × ${fulMul} = ${round(rawHours, 1)}`,
      rawHours,
      '小时/周',
    ),
    roleCount > 0
      ? step(
          '岗位封顶',
          `${roleLabel}人数 × 人均周工时 × 该环节占岗位工时比例`,
          `${roleCount} × ${a.hoursPerWeekPerHead} × ${def.roleShare} = ${round(capHours, 1)}`,
          capHours,
          '小时/周',
        )
      : step(
          '岗位封顶（无专职，按运营兼岗）',
          `运营人数 × 人均周工时 × 兼岗比例`,
          `${opsCount} × ${a.hoursPerWeekPerHead} × ${a.fallbackShare} = ${round(capHours, 1)}`,
          capHours,
          '小时/周',
        ),
    step('取两者较小值', 'min(公式估算, 岗位封顶)', `min(${round(rawHours, 1)}, ${round(capHours, 1)}) = ${round(hours, 1)}`, hours, '小时/周'),
  ])

  // ② AI 可替代比例：按经营模式取区间，再取区间内的位置
  const [lo, hi] = def.aiReplaceRatio[p.model]
  const ratio = lo + (hi - lo) * a.aiRatioPosition
  const aiRatio = metric(ratio, '%', [
    step(
      'AI 可替代比例',
      '下限 + (上限 − 下限) × 取值位置',
      `${pct(lo)} + (${pct(hi)} − ${pct(lo)}) × ${a.aiRatioPosition} = ${pct(ratio)}`,
      ratio,
      '%',
    ),
  ])

  // ③ 时薪：岗位月薪 ÷ 月计薪小时；无专职时用运营月薪
  const salary = roleCount > 0 ? safe(p.salary[def.role]) : safe(p.salary.ops)
  const wage = a.hoursPerMonth > 0 ? salary / a.hoursPerMonth : 0
  const hourlyWage = metric(wage, '元/小时', [
    step(
      '时薪',
      `${roleCount > 0 ? roleLabel : '运营（兼岗）'}月薪 ÷ 月计薪小时`,
      `${salary} ÷ ${a.hoursPerMonth} = ${round(wage, 1)}`,
      wage,
      '元/小时',
    ),
  ])

  // ④ 原始节省价值 = 每周人时 × AI 可替代比例 × 时薪 × 52
  const raw = hours * ratio * wage * a.weeksPerYear
  const rawSaving = metric(raw, '元/年', [
    step(
      '节省价值',
      '每周人时 × AI 可替代比例 × 时薪 × 年周数',
      `${round(hours, 1)} × ${pct(ratio)} × ${round(wage, 1)} × ${a.weeksPerYear} = ${Math.round(raw)}`,
      raw,
      '元/年',
    ),
  ])

  // ⑤ 痛点加权
  const hitPains = def.painTags.filter((t) => p.pains[t]) as Pain[]
  const customHits = (p.customPains ?? []).filter((c) => c.processId === def.id && c.text.trim())
  const weightSum = hitPains.reduce((s, t) => s + (p.pains[t] ?? 0), 0) + customHits.length
  const painMul = Math.min(a.painBoostCap, 1 + a.painBoostPerWeight * weightSum)
  const painMultiplier = metric(painMul, '倍', [
    step(
      '痛点加权',
      'min(封顶, 1 + 每份权重上调 × 命中痛点权重之和)（客户自述痛点每条按 1 份）',
      `min(${a.painBoostCap}, 1 + ${a.painBoostPerWeight} × ${weightSum}) = ${round(painMul, 2)}`,
      painMul,
      '倍',
    ),
  ])

  // ⑥ 现有工具覆盖：平台官方（按平台平均）/ ERP 或 SaaS 自带 / 自研，三者取最大
  const levelDiscount = { none: a.coverageNone, partial: a.coveragePartial, major: a.coverageMajor }
  const perPlatform = p.platforms.map((pl) => {
    const cov = def.officialCoverage.byPlatform[pl]
    const base = cov ? levelDiscount[cov.level] : a.coverageNone
    const using = !!(cov?.tool && p.officialTools.includes(cov.tool))
    const d = Math.min(0.95, base + (using ? a.usingOfficialBonus : 0))
    return { pl, cov, base, using, d }
  })
  const platDisc = perPlatform.length ? perPlatform.reduce((s, x) => s + x.d, 0) / perPlatform.length : 0
  const saasHit = !!def.saasCoverage && (p.saasTools ?? []).includes(def.saasCoverage.tool)
  const saasDisc = saasHit ? a.saasCoverage : 0
  const selfHit = (p.selfBuilt ?? []).includes(def.id)
  const selfDisc = selfHit ? a.selfCoverage : 0
  const covDisc = Math.min(0.95, Math.max(platDisc, saasDisc, selfDisc))
  const coverageSource: CoverageSource =
    covDisc <= 0 ? 'none' : covDisc === selfDisc && selfHit ? 'self' : covDisc === saasDisc && saasHit ? 'saas' : 'platform'
  const coverage = metric(covDisc, '%', [
    ...perPlatform.map((x) =>
      step(
        label(PLATFORMS, x.pl),
        x.cov ? `${COVERAGE_LABEL[x.cov.level]}覆盖：${x.cov.feature}` : '无官方覆盖',
        x.using ? `${pct(x.base)} + 已在用 ${pct(a.usingOfficialBonus)} = ${pct(x.d)}` : `${pct(x.d)}`,
        x.d,
        '%',
      ),
    ),
    step(
      '平台官方工具（按平台平均）',
      'Σ 各平台折扣 ÷ 平台数',
      perPlatform.length ? `(${perPlatform.map((x) => pct(x.d)).join(' + ')}) ÷ ${perPlatform.length} = ${pct(platDisc)}` : '未选平台 = 0%',
      platDisc,
      '%',
    ),
    step(
      'ERP / SaaS 自带功能',
      def.saasCoverage ? `${def.saasCoverage.feature}：在用 = ${pct(a.saasCoverage)}` : '没有对应的通用功能',
      saasHit ? `在用 → ${pct(saasDisc)}` : `未在用 → 0%`,
      saasDisc,
      '%',
    ),
    step('自研系统', `已覆盖 = ${pct(a.selfCoverage)}`, selfHit ? `已覆盖 → ${pct(selfDisc)}` : '未覆盖 → 0%', selfDisc, '%'),
    step(
      '现有工具覆盖折扣',
      'max(平台官方, ERP/SaaS 自带, 自研)，上限 95%',
      `max(${pct(platDisc)}, ${pct(saasDisc)}, ${pct(selfDisc)}) = ${pct(covDisc)}（来源：${COVERAGE_SOURCE_LABEL[coverageSource]}）`,
      covDisc,
      '%',
    ),
  ])

  // ⑦ 人力节省 = 原始节省 × 痛点加权 × (1 − 覆盖折扣)
  const labor = raw * painMul * (1 - covDisc)
  const laborSaving = metric(labor, '元/年', [
    ...weeklyHours.steps,
    ...aiRatio.steps,
    ...hourlyWage.steps,
    ...rawSaving.steps,
    ...painMultiplier.steps,
    step('现有工具覆盖折扣', 'max(平台官方, ERP/SaaS 自带, 自研)', `${pct(covDisc)}`, covDisc, '%'),
    step(
      '人力节省',
      '节省价值 × 痛点加权 × (1 − 覆盖折扣)',
      `${Math.round(raw)} × ${round(painMul, 2)} × (1 − ${pct(covDisc)}) = ${Math.round(labor)}`,
      labor,
      '元/年',
    ),
  ])

  // ⑦b 业务价值：每一项 = GMV × 指标连乘；损失类计入总价值，增收类只展示
  const gmv = gmvOf(p)
  const bv = def.bizValue
  const bizSteps: Step[] = [step('年 GMV（区间中值）', '按所选 GMV 区间取中值', wan(gmv), gmv, '元/年')]
  let bizRaw = 0
  if (bv) {
    const seen = new Set<BizMetricId>()
    for (const t of bv.terms) {
      for (const id of t.factors) {
        if (seen.has(id)) continue
        seen.add(id)
        const m = metricValue(id, p, a)
        bizSteps.push(step(BIZ_METRIC_MAP[id].label, m.source, metricDisplay(BIZ_METRIC_MAP[id], m.value), m.value, BIZ_METRIC_MAP[id].unit === '%' ? '%' : '月'))
      }
      const factors = t.factors.map((id) => {
        const v = metricValue(id, p, a).value
        return BIZ_METRIC_MAP[id].unit === '月' ? v / 12 : v
      })
      const v = gmv * factors.reduce((s, x) => s * x, 1)
      bizRaw += v
      const fDetail = t.factors
        .map((id) => {
          const v = metricValue(id, p, a).value
          return BIZ_METRIC_MAP[id].unit === '月' ? `${round(v, 1)}/12` : `${round(v * 100, 2)}%`
        })
        .join(' × ')
      bizSteps.push(
        step(t.label, `GMV × ${t.factors.map((id) => BIZ_METRIC_MAP[id].label).join(' × ')}`, `${wan(gmv)} × ${fDetail} = ${Math.round(v)}`, v, '元/年'),
      )
    }
  }
  const bizNet = bizRaw * (1 - covDisc)
  const finalBizStep = (name: string) =>
    step(
      name,
      `${bv ? bv.terms.map((t) => t.label).join(' + ') : '无'} × (1 − 覆盖折扣)`,
      `${Math.round(bizRaw)} × (1 − ${pct(covDisc)}) = ${Math.round(bizNet)}`,
      bizNet,
      '元/年',
    )
  const businessGain =
    bv?.kind === 'loss'
      ? metric(bizNet, '元/年', [...bizSteps, finalBizStep('业务损失减少')])
      : metric(0, '元/年', [step('业务损失减少', '本环节没有直接的损失线', bv ? '价值体现在增收，见“增收潜力”' : '作为其他环节的使能项', 0, '元/年')])
  const upside =
    bv?.kind === 'upside'
      ? metric(bizNet, '元/年', [...bizSteps, finalBizStep('增收潜力（推测性，不计入总价值）')])
      : metric(0, '元/年', [step('增收潜力', '本环节不估算增收', '0', 0, '元/年')])

  // ⑦c 总价值 = 人力节省 + 业务损失减少
  const total = labor + businessGain.value
  const totalValue = metric(total, '元/年', [
    step('人力节省', '见人力节省计算过程', `${Math.round(labor)}`, labor, '元/年'),
    step('业务损失减少', '见业务损失减少计算过程', `${Math.round(businessGain.value)}`, businessGain.value, '元/年'),
    step('总价值', '人力节省 + 业务损失减少（增收潜力不计入）', `${Math.round(labor)} + ${Math.round(businessGain.value)} = ${Math.round(total)}`, total, '元/年'),
  ])

  // ⑧ 可行性 = 基础可行性 × 数据就绪度 × 跨平台打通难度 × 财务系统系数 − 口径无人管扣分 + BI 加分
  const needsInternal = def.dataDeps.some((d) => d.internal)
  const rd = dataReadiness(p, a)
  const readiness = needsInternal ? rd.value : 1
  const n = Math.max(1, p.platforms.length)
  const platFactor = def.crossPlatform ? Math.max(a.platformFloor, 1 - a.platformPenalty * (n - 1)) : 1
  const finFactor = def.id === 'recon' && (p.data.finance === 'none' || p.data.finance === 'sheet') ? a.weakFinanceFactor : 1
  const ownerPen = def.needsMetricOwner && !p.data.metricOwner ? a.noOwnerPenalty : 0
  const bi = p.hasBI ? a.biBonus : 0
  const feas = Math.max(0, Math.min(1, def.baseFeasibility * readiness * platFactor * finFactor - ownerPen + bi))
  const feasibility = metric(feas, '%', [
    step('技术成熟度', '该环节基础可行性', `${pct(def.baseFeasibility)}`, def.baseFeasibility, '%'),
    step(
      '数据就绪度',
      needsInternal ? '依赖企业内部数据：存放位置分（订单、库存平均）× 取数分' : '只用平台数据 = 1',
      needsInternal ? `${rd.detail} = ${round(readiness, 2)}` : '1',
      readiness,
      '倍',
    ),
    step(
      '跨平台打通难度',
      def.crossPlatform ? 'max(下限, 1 − 每平台扣分 × (平台数 − 1))' : '单平台环节 = 1',
      def.crossPlatform ? `max(${a.platformFloor}, 1 − ${a.platformPenalty} × (${n} − 1)) = ${round(platFactor, 2)}` : '1',
      platFactor,
      '倍',
    ),
    ...(def.id === 'recon'
      ? [step('财务系统', '财务只有表格或没有系统时打折', `${finFactor}`, finFactor, '倍')]
      : []),
    ...(def.needsMetricOwner
      ? [step('指标口径', '口径敏感环节：没人负责口径时扣分', p.data.metricOwner ? '有人负责 → 0' : `没人负责 → −${a.noOwnerPenalty}`, ownerPen, '分')]
      : []),
    step(
      '可行性',
      '技术成熟度 × 数据就绪度 × 打通难度 × 财务系数 − 口径扣分 + BI 加分（0–100%）',
      `${def.baseFeasibility} × ${round(readiness, 2)} × ${round(platFactor, 2)} × ${finFactor} − ${ownerPen} + ${bi} = ${pct(feas)}`,
      feas,
      '%',
    ),
  ])

  // ⑨ 风险折扣
  const riskVal = { low: a.riskLow, mid: a.riskMid, high: a.riskHigh }[def.lossRisk.level]
  const riskDiscount = metric(riskVal, '%', [
    step(
      '资损风险折扣',
      `资损风险等级：${RISK_LABEL[def.lossRisk.level]}`,
      `${def.lossRisk.source} → ${pct(riskVal)}`,
      riskVal,
      '%',
    ),
  ])

  // ⑩ 优先级指数 = 总价值（万元）× 可行性 × (1 − 风险折扣)；覆盖折扣已在总价值里计入
  const prio = (total / 10_000) * feas * (1 - riskVal)
  const priority = metric(prio, '分', [
    step(
      '优先级指数',
      '总价值(万) × 可行性 × (1 − 风险折扣)',
      `${round(total / 10_000, 2)} × ${pct(feas)} × (1 − ${pct(riskVal)}) = ${round(prio, 2)}`,
      prio,
      '分',
    ),
  ])

  // 实施难度（矩阵横轴）= (1 − 可行性) + 风险折扣
  const diff = 1 - feas + riskVal
  const difficulty = metric(diff, '分', [
    step('实施难度', '(1 − 可行性) + 风险折扣', `(1 − ${pct(feas)}) + ${pct(riskVal)} = ${round(diff, 2)}`, diff, '分'),
  ])

  // 上线周期 = 基础周数 + 数据底座补课 + 手工取数 + 平台数超过 2 个时每多一个 +1 周
  const extraStore = needsInternal && isWeakStore(p) ? a.weakStoreExtraWeeks : 0
  const extraManual = needsInternal && p.data.access === 'manual' ? a.manualExtraWeeks : 0
  const extraPlat = def.crossPlatform ? Math.max(0, p.platforms.length - 2) : 0
  const weeks = def.launchWeeks + extraStore + extraManual + extraPlat
  const launchWeeks = metric(weeks, '周', [
    step(
      '预计上线周期',
      '基础周数 + 数据在表格/后台补底座 + 手工取数 + 超过 2 个平台每多一个 +1 周',
      `${def.launchWeeks} + ${extraStore} + ${extraManual} + ${extraPlat} = ${weeks}`,
      weeks,
      '周',
    ),
  ])

  return {
    weeklyHours,
    aiRatio,
    hourlyWage,
    rawSaving,
    painMultiplier,
    coverage,
    coverageSource,
    laborSaving,
    businessGain,
    upside,
    totalValue,
    feasibility,
    riskDiscount,
    priority,
    difficulty,
    launchWeeks,
    hitPains,
  }
}

export function diagnose(
  profile: Profile,
  assumptions: Assumptions = DEFAULT_ASSUMPTIONS,
  processes: ProcessDef[] = PROCESSES,
): DiagnosisResult {
  const a = assumptions
  const scored = processes.map((def) => ({ def, s: scoreProcess(def, profile, a) }))

  // 排序：优先级降序，相同则按流程顺序，保证结果确定
  const ranked = [...scored].sort((x, y) => y.s.priority.value - x.s.priority.value || x.def.order - y.def.order)
  const rankOf = new Map(ranked.map((x, i) => [x.def.id, i + 1]))

  // 标签：现有工具覆盖够高 → 用现有工具；其余按优先级取前 N 且可行性达标 → 自建 Agent；剩下暂缓
  const labels = new Map<string, Label>()
  let agentSlots = a.agentTopN
  for (const x of ranked) {
    if (x.s.coverage.value >= a.coveredThreshold) labels.set(x.def.id, 'covered')
    else if (agentSlots > 0 && x.s.feasibility.value >= a.agentMinFeasibility && x.s.totalValue.value > 0) {
      labels.set(x.def.id, 'agent')
      agentSlots--
    } else labels.set(x.def.id, 'defer')
  }

  const tv = median(scored.map((x) => x.s.totalValue.value))
  const td = median(scored.map((x) => x.s.difficulty.value))

  const results: ProcessResult[] = scored.map(({ def, s }) => {
    const lab = labels.get(def.id) as Label
    const v = s.totalValue.value
    const d = s.difficulty.value
    const quadrant: Quadrant = v >= tv ? (d < td ? 'quickWin' : 'bigBet') : d < td ? 'fillIn' : 'skip'
    const mode: Mode =
      lab === 'covered' ? 'covered' : lab === 'defer' ? 'defer' : def.lossRisk.level === 'high' ? 'suggest' : 'auto'
    return {
      id: def.id,
      name: def.name,
      order: def.order,
      role: def.role,
      ...s,
      rank: rankOf.get(def.id) as number,
      label: lab,
      quadrant,
      mode,
      humanGates: def.humanGate,
    }
  })

  const agents = results.filter((r) => r.label === 'agent').sort((x, y) => x.rank - y.rank)
  const sumOf = (pick: (r: ProcessResult) => Metric, name: string, what: string) => {
    const v = agents.reduce((acc, r) => acc + pick(r).value, 0)
    return metric(v, '元/年', [
      ...agents.map((r) => step(r.name, what, `${Math.round(pick(r).value)}`, pick(r).value, '元/年')),
      step(
        name,
        `Σ 建议自建 Agent 环节的${what}`,
        agents.length ? `${agents.map((r) => Math.round(pick(r).value)).join(' + ')} = ${Math.round(v)}` : '0',
        v,
        '元/年',
      ),
    ])
  }
  const agentLabor = sumOf((r) => r.laborSaving, '人力节省合计', '人力节省')
  const agentBusiness = sumOf((r) => r.businessGain, '业务损失减少合计', '业务损失减少')
  const agentTotal = sumOf((r) => r.totalValue, '年化总价值合计', '总价值')
  const agentUpside = sumOf((r) => r.upside, '增收潜力合计（不计入）', '增收潜力')

  const ranking = ranked.map((x) => x.def.id)
  // 首选 3 个环节 = 建议自建 Agent 的前 3 名；不够 3 个时按优先级补齐
  const top3 = [...agents.map((r) => r.id), ...ranking.filter((id) => labels.get(id) !== 'agent')].slice(0, 3)
  return {
    processes: results,
    ranking,
    top3,
    totals: {
      agentLabor,
      agentBusiness,
      agentTotal,
      agentUpside,
      agentCount: agents.length,
      coveredCount: results.filter((r) => r.label === 'covered').length,
      deferCount: results.filter((r) => r.label === 'defer').length,
    },
    thresholds: { value: tv, difficulty: td },
    roadmap: buildRoadmap(results, profile, processes),
  }
}
