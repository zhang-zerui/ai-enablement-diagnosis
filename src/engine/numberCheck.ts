// 数字一致性校验：LLM 写出的方案里，每个数字都必须能在结构化结果里找到。
// 做法：从文本里抽出“数字 + 单位”，按单位归类后和结果里的数字集合比对，允许显示精度内的四舍五入。

import { GMV_BANDS, ORDER_BANDS } from '../data/options'
import type { DiagnosisResult, Profile } from './types'

export type NumKind = 'money' | 'percent' | 'hours' | 'weeks' | 'days' | 'count'

export interface NumToken {
  text: string
  start: number
  end: number
  value: number
  kind: NumKind
  ok: boolean
}

export interface CheckResult {
  tokens: NumToken[]
  unmatched: NumToken[]
  passed: boolean
}

const RE = /(\d{1,3}(?:,\d{3})+|\d+(?:\.\d+)?)\s*(亿元|亿|万元|万|元|%|％|个百分点|小时|周|天|人|个|项|倍|单|款|家)?/g

export interface AllowedSets {
  money: number[]
  percent: number[]
  hours: number[]
  weeks: number[]
  days: number[]
  count: number[]
}

/** 从诊断结果和客户画像里收集所有“允许出现”的数字 */
export function collectAllowed(result: DiagnosisResult, profile: Profile): AllowedSets {
  const t = result.totals
  const money: number[] = [t.agentLabor.value, t.agentBusiness.value, t.agentTotal.value, t.agentUpside.value]
  const percent: number[] = [100]
  const hours: number[] = []
  const weeks: number[] = []
  const count: number[] = [
    result.processes.length,
    3,
    // 路线图的天数区间“第 31–60 天”中，前一个数没有单位
    30, 31, 60, 61, 90,
    result.totals.agentCount,
    result.totals.coveredCount,
    result.totals.deferCount,
    profile.skuCount,
    profile.platforms.length,
    profile.regions.length,
    Object.values(profile.team).reduce((s, n) => s + n, 0),
    ...Object.values(profile.team),
    ...Object.values(profile.salary),
  ]
  const g = GMV_BANDS.find((b) => b.id === profile.gmvBand)
  const o = ORDER_BANDS.find((b) => b.id === profile.ordersBand)
  if (g) money.push(g.mid)
  if (o) count.push(o.mid)

  for (const r of result.processes) {
    money.push(r.totalValue.value, r.laborSaving.value, r.businessGain.value, r.upside.value, r.rawSaving.value, r.hourlyWage.value)
    percent.push(r.aiRatio.value * 100, r.coverage.value * 100, r.feasibility.value * 100, r.riskDiscount.value * 100)
    hours.push(r.weeklyHours.value)
    weeks.push(r.launchWeeks.value)
    count.push(r.rank, r.priority.value, r.painMultiplier.value, r.order)
    for (const m of [r.laborSaving, r.businessGain, r.upside]) {
      for (const s of m.steps) {
        if (s.unit === '元/年') money.push(s.value)
        if (s.unit === '%') percent.push(s.value * 100)
      }
    }
  }
  return { money, percent, hours, weeks, days: [30, 60, 90, 1, 31, 61], count }
}

function close(x: number, v: number, kind: NumKind, unitScale: number) {
  if (kind === 'money') {
    // “12.3 万” 显示精度 0.1 万；“123,456 元” 允许 0.5% 误差
    if (unitScale >= 10_000) {
      const shown = x
      const vv = v / unitScale
      return [0, 1, 2].some((d) => Math.abs(round(vv, d) - shown) < 1e-9) || Math.abs(vv - shown) <= 0.05 + 1e-9
    }
    return Math.abs(x - v) <= Math.max(1, Math.abs(v) * 0.005)
  }
  // 其他：允许 0/1/2 位小数的四舍五入
  return [0, 1, 2].some((d) => Math.abs(round(v, d) - x) < 1e-9)
}

const round = (n: number, d: number) => Math.round((n + Number.EPSILON) * 10 ** d) / 10 ** d

export function checkNumbers(text: string, allowed: AllowedSets): CheckResult {
  const tokens: NumToken[] = []
  for (const m of text.matchAll(RE)) {
    const raw = m[1].replace(/,/g, '')
    const value = Number(raw)
    const unit = m[2] ?? ''
    let kind: NumKind = 'count'
    let scale = 1
    if (unit.startsWith('亿')) (kind = 'money'), (scale = 100_000_000)
    else if (unit.startsWith('万')) (kind = 'money'), (scale = 10_000)
    else if (unit === '元') kind = 'money'
    else if (unit === '%' || unit === '％' || unit === '个百分点') kind = 'percent'
    else if (unit === '小时') kind = 'hours'
    else if (unit === '周') kind = 'weeks'
    else if (unit === '天') kind = 'days'

    // 方案里常见的“第 1 阶段”“3 个环节”这类小整数序号不当作数据核对
    const isOrdinal = kind === 'count' && Number.isInteger(value) && value <= 10
    const pool = allowed[kind]
    const ok = isOrdinal || pool.some((v) => close(value, v, kind, scale))
    const start = m.index ?? 0
    tokens.push({ text: m[0].trimEnd(), start, end: start + m[0].trimEnd().length, value, kind, ok })
  }
  const unmatched = tokens.filter((t) => !t.ok)
  return { tokens, unmatched, passed: unmatched.length === 0 }
}
