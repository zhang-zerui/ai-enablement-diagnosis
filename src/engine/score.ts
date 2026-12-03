// 评分引擎：纯函数。同样的画像 + 同样的系数 → 同样的分数和金额。
// 每个输出数字都带 steps，界面可以逐项展开“计算过程”。

import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions'
import { COVERAGE_LABEL, ORDER_BANDS, PLATFORMS, RISK_LABEL, ROLES, label } from '../data/options'
import { PROCESSES } from '../data/processes'
import { buildRoadmap } from './roadmap'
import { pct, round } from './format'
import type {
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
  const weightSum = hitPains.reduce((s, t) => s + (p.pains[t] ?? 0), 0)
  const painMul = Math.min(a.painBoostCap, 1 + a.painBoostPerWeight * weightSum)
  const painMultiplier = metric(painMul, '倍', [
    step(
      '痛点加权',
      'min(封顶, 1 + 每份权重上调 × 命中痛点权重之和)',
      `min(${a.painBoostCap}, 1 + ${a.painBoostPerWeight} × ${weightSum}) = ${round(painMul, 2)}`,
      painMul,
      '倍',
    ),
  ])

  // ⑥ 官方覆盖折扣：按客户实际所在平台逐个取覆盖程度，再取平均
  const levelDiscount = { none: a.coverageNone, partial: a.coveragePartial, major: a.coverageMajor }
  const perPlatform = p.platforms.map((pl) => {
    const cov = def.officialCoverage.byPlatform[pl]
    const base = cov ? levelDiscount[cov.level] : a.coverageNone
    const using = !!(cov?.tool && p.officialTools.includes(cov.tool))
    const d = Math.min(0.95, base + (using ? a.usingOfficialBonus : 0))
    return { pl, cov, base, using, d }
  })
  const offDisc = perPlatform.length ? perPlatform.reduce((s, x) => s + x.d, 0) / perPlatform.length : 0
  const officialDiscount = metric(offDisc, '%', [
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
      '按平台平均',
      'Σ 各平台折扣 ÷ 平台数',
      perPlatform.length ? `(${perPlatform.map((x) => pct(x.d)).join(' + ')}) ÷ ${perPlatform.length} = ${pct(offDisc)}` : '未选平台 = 0%',
      offDisc,
      '%',
    ),
  ])

  // ⑦ 自建增量年节省 = 原始节省 × 痛点加权 × (1 − 官方覆盖折扣)
  const saving = raw * painMul * (1 - offDisc)
  const annualSaving = metric(saving, '元/年', [
    ...weeklyHours.steps,
    ...aiRatio.steps,
    ...hourlyWage.steps,
    ...rawSaving.steps,
    ...painMultiplier.steps,
    step('官方覆盖折扣', 'Σ 各平台折扣 ÷ 平台数', `${pct(offDisc)}`, offDisc, '%'),
    step(
      '自建增量年节省',
      '节省价值 × 痛点加权 × (1 − 官方覆盖折扣)',
      `${Math.round(raw)} × ${round(painMul, 2)} × (1 − ${pct(offDisc)}) = ${Math.round(saving)}`,
      saving,
      '元/年',
    ),
  ])

  // ⑧ 可行性 = 基础可行性 × 数据就绪度 × 跨平台打通难度 + BI 加分
  const needsErp = def.dataDeps.some((d) => d.needsErp)
  const erpFactor = needsErp && p.erp === 'none' ? a.noErpFactor : 1
  const n = Math.max(1, p.platforms.length)
  const platFactor = def.crossPlatform ? Math.max(a.platformFloor, 1 - a.platformPenalty * (n - 1)) : 1
  const bi = p.hasBI ? a.biBonus : 0
  const feas = Math.max(0, Math.min(1, def.baseFeasibility * erpFactor * platFactor + bi))
  const feasibility = metric(feas, '%', [
    step('技术成熟度', '该环节基础可行性', `${pct(def.baseFeasibility)}`, def.baseFeasibility, '%'),
    step(
      '数据就绪度',
      needsErp ? '依赖 ERP 数据：有 ERP = 1，无 ERP = 无 ERP 系数' : '不依赖 ERP = 1',
      `${erpFactor}`,
      erpFactor,
      '倍',
    ),
    step(
      '跨平台打通难度',
      def.crossPlatform ? 'max(下限, 1 − 每平台扣分 × (平台数 − 1))' : '单平台环节 = 1',
      def.crossPlatform ? `max(${a.platformFloor}, 1 − ${a.platformPenalty} × (${n} − 1)) = ${round(platFactor, 2)}` : '1',
      platFactor,
      '倍',
    ),
    step(
      '可行性',
      '技术成熟度 × 数据就绪度 × 打通难度 + BI 加分（上限 100%）',
      `${def.baseFeasibility} × ${erpFactor} × ${round(platFactor, 2)} + ${bi} = ${pct(feas)}`,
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

  // ⑩ 优先级指数 = 自建增量年节省（万元）× 可行性 × (1 − 风险折扣)
  // 官方覆盖折扣已在 ⑦ 中计入，等价于 价值 × 可行性 × (1 − 风险折扣) × (1 − 官方覆盖折扣)
  const prio = (saving / 10_000) * feas * (1 - riskVal)
  const priority = metric(prio, '分', [
    step(
      '优先级指数',
      '原始节省(万) × 痛点加权 × 可行性 × (1 − 风险折扣) × (1 − 官方覆盖折扣)',
      `${round(raw / 10_000, 2)} × ${round(painMul, 2)} × ${pct(feas)} × (1 − ${pct(riskVal)}) × (1 − ${pct(offDisc)}) = ${round(prio, 2)}`,
      prio,
      '分',
    ),
  ])

  // 实施难度（矩阵横轴）= (1 − 可行性) + 风险折扣
  const diff = 1 - feas + riskVal
  const difficulty = metric(diff, '分', [
    step('实施难度', '(1 − 可行性) + 风险折扣', `(1 − ${pct(feas)}) + ${pct(riskVal)} = ${round(diff, 2)}`, diff, '分'),
  ])

  // 上线周期 = 基础周数 + 无 ERP 补数据底座 + 平台数超过 2 个时每多一个 +1 周
  const extraErp = needsErp && p.erp === 'none' ? a.noErpExtraWeeks : 0
  const extraPlat = def.crossPlatform ? Math.max(0, p.platforms.length - 2) : 0
  const weeks = def.launchWeeks + extraErp + extraPlat
  const launchWeeks = metric(weeks, '周', [
    step(
      '预计上线周期',
      '基础周数 + 无 ERP 补数据底座 + 超过 2 个平台每多一个 +1 周',
      `${def.launchWeeks} + ${extraErp} + ${extraPlat} = ${weeks}`,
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
    officialDiscount,
    annualSaving,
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

  // 标签：官方覆盖够高 → 用官方工具；其余按优先级取前 N 且可行性达标 → 自建 Agent；剩下暂缓
  const labels = new Map<string, Label>()
  let agentSlots = a.agentTopN
  for (const x of ranked) {
    if (x.s.officialDiscount.value >= a.officialThreshold) labels.set(x.def.id, 'official')
    else if (agentSlots > 0 && x.s.feasibility.value >= a.agentMinFeasibility && x.s.annualSaving.value > 0) {
      labels.set(x.def.id, 'agent')
      agentSlots--
    } else labels.set(x.def.id, 'defer')
  }

  const tv = median(scored.map((x) => x.s.annualSaving.value))
  const td = median(scored.map((x) => x.s.difficulty.value))

  const results: ProcessResult[] = scored.map(({ def, s }) => {
    const lab = labels.get(def.id) as Label
    const v = s.annualSaving.value
    const d = s.difficulty.value
    const quadrant: Quadrant = v >= tv ? (d < td ? 'quickWin' : 'bigBet') : d < td ? 'fillIn' : 'skip'
    const mode: Mode =
      lab === 'official' ? 'official' : lab === 'defer' ? 'defer' : def.lossRisk.level === 'high' ? 'suggest' : 'auto'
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
  const agentTotal = agents.reduce((s, r) => s + r.annualSaving.value, 0)
  const agentSaving = metric(agentTotal, '元/年', [
    ...agents.map((r) =>
      step(r.name, '自建增量年节省', `${Math.round(r.annualSaving.value)}`, r.annualSaving.value, '元/年'),
    ),
    step(
      '合计',
      'Σ 建议自建 Agent 环节的自建增量年节省',
      agents.length ? `${agents.map((r) => Math.round(r.annualSaving.value)).join(' + ')} = ${Math.round(agentTotal)}` : '0',
      agentTotal,
      '元/年',
    ),
  ])

  const ranking = ranked.map((x) => x.def.id)
  // 首选 3 个环节 = 建议自建 Agent 的前 3 名；不够 3 个时按优先级补齐
  const top3 = [...agents.map((r) => r.id), ...ranking.filter((id) => labels.get(id) !== 'agent')].slice(0, 3)
  return {
    processes: results,
    ranking,
    top3,
    totals: {
      agentSaving,
      agentCount: agents.length,
      officialCount: results.filter((r) => r.label === 'official').length,
      deferCount: results.filter((r) => r.label === 'defer').length,
    },
    thresholds: { value: tv, difficulty: td },
    roadmap: buildRoadmap(results, profile, processes),
  }
}
