import { describe, expect, test } from 'vitest'
import { dataReadiness, diagnose, metricValue } from '../src/engine/score'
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

  test('工贸小家电首选利润核算和库存补货', () => {
    expect(rb.top3.slice(0, 2).sort()).toEqual(['inventory', 'selection'])
  })

  test('工贸小家电的广告投放识别为“用现有工具”（平台官方）', () => {
    const ads = rb.processes.find((p) => p.id === 'ads')!
    expect(ads.label).toBe('covered')
    expect(ads.coverageSource).toBe('platform')
  })

  test('业务损失减少是工贸小家电价值的主体，增收潜力不计入总价值', () => {
    const t = rb.totals
    expect(t.agentBusiness.value).toBeGreaterThan(t.agentLabor.value)
    expect(t.agentTotal.value).toBeCloseTo(t.agentLabor.value + t.agentBusiness.value, 6)
    for (const r of [ra, rb, rc]) {
      for (const p of r.processes) expect(p.totalValue.value).toBeCloseTo(p.laborSaving.value + p.businessGain.value, 6)
    }
    // 铺货小卖首选环节只有增收潜力、没有损失线
    const dl = rc.processes.find((p) => p.id === 'dataListing')!
    expect(dl.upside.value).toBeGreaterThan(0)
    expect(dl.businessGain.value).toBe(0)
  })

  test('高资损环节只建议 AI 出建议 + 人审批', () => {
    for (const r of [ra, rb, rc]) {
      for (const p of r.processes) {
        if (p.label === 'agent' && p.riskDiscount.value === DEFAULT_ASSUMPTIONS.riskHigh) expect(p.mode).toBe('suggest')
      }
    }
  })

  test('数据在表格或只在后台时，依赖内部数据的环节可行性更低、上线更晚', () => {
    const good = { ...B, data: { ...B.data, orderStore: 'saasErp' as const, inventoryStore: 'saasErp' as const, access: 'api' as const } }
    const bad = { ...B, data: { ...B.data, orderStore: 'platformOnly' as const, inventoryStore: 'sheet' as const, access: 'manual' as const } }
    const g = diagnose(good).processes.find((p) => p.id === 'inventory')!
    const b = diagnose(bad).processes.find((p) => p.id === 'inventory')!
    expect(b.feasibility.value).toBeLessThan(g.feasibility.value)
    expect(b.launchWeeks.value).toBeGreaterThan(g.launchWeeks.value)
    expect(dataReadiness(bad, DEFAULT_ASSUMPTIONS).value).toBeCloseTo(((0.65 + 0.75) / 2) * 0.8, 6)
    // 只用平台数据的环节不受影响
    const gc = diagnose(good).processes.find((p) => p.id === 'cs')!
    const bc = diagnose(bad).processes.find((p) => p.id === 'cs')!
    expect(bc.feasibility.value).toBe(gc.feasibility.value)
  })

  test('没人管口径：利润和对账可行性下调，路线图加口径工作坊', () => {
    const owned = diagnose({ ...B, data: { ...B.data, metricOwner: true } })
    for (const id of ['selection', 'recon']) {
      const a = owned.processes.find((p) => p.id === id)!.feasibility.value
      const b = rb.processes.find((p) => p.id === id)!.feasibility.value
      expect(a - b).toBeCloseTo(DEFAULT_ASSUMPTIONS.noOwnerPenalty, 6)
    }
    expect(rb.roadmap[1].items.some((i) => i.name === '口径定义工作坊')).toBe(true)
    expect(owned.roadmap[1].items.some((i) => i.name === '口径定义工作坊')).toBe(false)
  })

  test('自研或 ERP 自带功能覆盖的环节标为“用现有工具”', () => {
    const selfBuilt = diagnose({ ...B, selfBuilt: ['inventory'] }).processes.find((p) => p.id === 'inventory')!
    expect(selfBuilt.label).toBe('covered')
    expect(selfBuilt.coverageSource).toBe('self')
    const saas = diagnose({ ...B, saasTools: ['saasRecon'] }).processes.find((p) => p.id === 'recon')!
    expect(saas.label).toBe('covered')
    expect(saas.coverageSource).toBe('saas')
  })

  test('客户自述痛点抬高关联环节', () => {
    const base = rb.processes.find((p) => p.id === 'po')!
    const withPain = diagnose({ ...B, customPains: [{ text: '供应商经常改价', processId: 'po' }] }).processes.find((p) => p.id === 'po')!
    expect(withPain.painMultiplier.value).toBeGreaterThan(base.painMultiplier.value)
    expect(withPain.totalValue.value).toBeGreaterThan(base.totalValue.value)
  })

  test('痛点档位放大业务指标；客户填了实际值就不再乘档位', () => {
    const a = DEFAULT_ASSUMPTIONS
    expect(metricValue('stockoutLoss', B, a).value).toBeCloseTo(0.02 * a.painLevel2, 9)
    expect(metricValue('stockoutLoss', { ...B, pains: {} }, a).value).toBeCloseTo(0.02 * a.painLevel0, 9)
    expect(metricValue('stockoutLoss', { ...B, metrics: { stockoutLoss: 0.01 } }, a).value).toBe(0.01)
    // 不带痛点的事实类指标直接用基准
    expect(metricValue('adRate', B, a).value).toBe(0.08)
  })

  test('每个数字都有计算过程', () => {
    for (const p of ra.processes) {
      for (const m of [p.weeklyHours, p.aiRatio, p.hourlyWage, p.laborSaving, p.businessGain, p.upside, p.totalValue, p.feasibility, p.riskDiscount, p.coverage, p.priority, p.difficulty, p.launchWeeks]) {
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
      for (const v of [p.laborSaving.value, p.businessGain.value, p.totalValue.value, p.priority.value, p.feasibility.value, p.weeklyHours.value]) {
        expect(Number.isFinite(v)).toBe(true)
        expect(v).toBeGreaterThanOrEqual(0)
      }
    }
  }

  test('SKU 为 0 不报错', () => {
    const r = diagnose({ ...A, skuCount: 0 })
    allNumbersFinite(r)
  })

  test('团队为 0 不报错，人力节省为 0，业务损失线照算', () => {
    const team = { ops: 0, ads: 0, design: 0, cs: 0, supply: 0, finance: 0 }
    const r = diagnose({ ...C, team })
    allNumbersFinite(r)
    expect(r.totals.agentLabor.value).toBe(0)
    expect(r.processes.some((p) => p.businessGain.value > 0)).toBe(true)
  })

  test('客户填了非法指标（负数、NaN）时回退到基准', () => {
    const r = diagnose({ ...B, metrics: { adRate: -1, stockoutLoss: Number.NaN } })
    allNumbersFinite(r)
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
  test('调高官方覆盖折扣会让更多环节标成“用现有工具”', () => {
    const base = diagnose(A).totals.coveredCount
    const more = diagnose(A, { ...DEFAULT_ASSUMPTIONS, coverageMajor: 0.95, coveragePartial: 0.7 }).totals.coveredCount
    expect(more).toBeGreaterThan(base)
  })
})
