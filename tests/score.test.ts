import { describe, expect, test } from 'vitest'
import { diagnose } from '../src/engine/score'
import { PRESETS, EMPTY_PROFILE } from '../src/data/presets'
import { DEFAULT_ASSUMPTIONS } from '../src/data/assumptions'
import type { Profile } from '../src/engine/types'

const [A, B, C] = PRESETS.map((p) => p.profile)

describe('3 个示例客户', () => {
  const ra = diagnose(A)
  const rb = diagnose(B)
  const rc = diagnose(C)

  test('Top3 环节各不相同', () => {
    const key = (ids: string[]) => [...ids].sort().join(',')
    expect(new Set([key(ra.top3), key(rb.top3), key(rc.top3)]).size).toBe(3)
    // 首选环节也互不相同
    expect(new Set([ra.top3[0], rb.top3[0], rc.top3[0]]).size).toBe(3)
  })

  test('铺货小卖首选数据清洗与批量刊登', () => {
    expect(rc.top3[0]).toBe('dataListing')
  })

  test('工贸小家电首选利润核算，库存进 Top3', () => {
    expect(rb.top3[0]).toBe('selection')
    expect(rb.top3).toContain('inventory')
  })

  test('工贸小家电的广告投放识别为“用官方工具”', () => {
    expect(rb.processes.find((p) => p.id === 'ads')?.label).toBe('official')
  })

  test('高资损环节只建议 AI 出建议 + 人审批', () => {
    for (const r of [ra, rb, rc]) {
      for (const p of r.processes) {
        if (p.label === 'agent' && p.riskDiscount.value === DEFAULT_ASSUMPTIONS.riskHigh) expect(p.mode).toBe('suggest')
      }
    }
  })

  test('无 ERP 时依赖 ERP 的环节可行性被下调', () => {
    const sel = rc.processes.find((p) => p.id === 'selection')!
    expect(sel.feasibility.steps.find((s) => s.label === '数据就绪度')?.value).toBe(DEFAULT_ASSUMPTIONS.noErpFactor)
  })

  test('每个数字都有计算过程', () => {
    for (const p of ra.processes) {
      for (const m of [p.weeklyHours, p.aiRatio, p.hourlyWage, p.annualSaving, p.feasibility, p.riskDiscount, p.officialDiscount, p.priority, p.difficulty, p.launchWeeks]) {
        expect(m.steps.length).toBeGreaterThan(0)
        expect(m.steps.at(-1)!.value).toBeCloseTo(m.value, 6)
      }
    }
  })
})

describe('确定性', () => {
  test('同一输入运行两次结果一致', () => {
    for (const p of PRESETS) {
      expect(diagnose(p.profile)).toEqual(diagnose(structuredClone(p.profile)))
    }
  })

  test('不修改输入画像', () => {
    const copy = structuredClone(B)
    diagnose(B)
    expect(B).toEqual(copy)
  })
})

describe('边界值', () => {
  const allNumbersFinite = (r: ReturnType<typeof diagnose>) => {
    for (const p of r.processes) {
      for (const v of [p.annualSaving.value, p.priority.value, p.feasibility.value, p.weeklyHours.value]) {
        expect(Number.isFinite(v)).toBe(true)
        expect(v).toBeGreaterThanOrEqual(0)
      }
    }
  }

  test('SKU 为 0 不报错', () => {
    const r = diagnose({ ...A, skuCount: 0 })
    allNumbersFinite(r)
  })

  test('团队为 0 不报错，节省为 0', () => {
    const team = { ops: 0, ads: 0, design: 0, cs: 0, supply: 0, finance: 0 }
    const r = diagnose({ ...C, team })
    allNumbersFinite(r)
    expect(r.totals.agentSaving.value).toBe(0)
    expect(r.totals.agentCount).toBe(0)
  })

  test('不选平台、不选站点、SKU 为负数或 NaN 也不报错', () => {
    const p: Profile = { ...EMPTY_PROFILE, platforms: [], regions: [], skuCount: Number.NaN }
    allNumbersFinite(diagnose(p))
    allNumbersFinite(diagnose({ ...EMPTY_PROFILE, skuCount: -5 }))
  })

  test('月薪为 0、月计薪小时为 0 不报错', () => {
    const salary = { ops: 0, ads: 0, design: 0, cs: 0, supply: 0, finance: 0 }
    allNumbersFinite(diagnose({ ...A, salary }))
    allNumbersFinite(diagnose(A, { ...DEFAULT_ASSUMPTIONS, hoursPerMonth: 0 }))
  })
})

describe('假设可调', () => {
  test('调高官方覆盖折扣会让更多环节标成“用官方工具”', () => {
    const base = diagnose(A).totals.officialCount
    const more = diagnose(A, { ...DEFAULT_ASSUMPTIONS, coverageMajor: 0.95, coveragePartial: 0.7 }).totals.officialCount
    expect(more).toBeGreaterThan(base)
  })
})
