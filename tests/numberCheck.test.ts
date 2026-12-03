import { describe, expect, test } from 'vitest'
import { diagnose } from '../src/engine/score'
import { PRESETS } from '../src/data/presets'
import { checkNumbers, collectAllowed } from '../src/engine/numberCheck'
import { buildFacts, templateProposal } from '../src/engine/proposalTemplate'

describe('数字一致性校验', () => {
  for (const p of PRESETS) {
    test(`${p.title}：本地模板方案全部通过校验`, () => {
      const r = diagnose(p.profile)
      const text = templateProposal(buildFacts(r, p.profile))
      const c = checkNumbers(text, collectAllowed(r, p.profile))
      expect(c.unmatched.map((t) => t.text)).toEqual([])
      expect(c.tokens.length).toBeGreaterThan(3)
    })
  }

  test('能拦截编造的金额和百分比', () => {
    const { profile } = PRESETS[1]
    const r = diagnose(profile)
    const real = buildFacts(r, profile).totalAgentSaving
    const text = `预计年省 ${real}元，广告浪费减少 37%，ROI 提升到 8.8 倍，节省 999 万元。`
    const c = checkNumbers(text, collectAllowed(r, profile))
    expect(c.unmatched.map((t) => t.text)).toEqual(['37%', '8.8 倍', '999 万元'])
  })

  test('四舍五入后的金额能匹配', () => {
    const { profile } = PRESETS[0]
    const r = diagnose(profile)
    const v = r.processes[0].annualSaving.value
    const allowed = collectAllowed(r, profile)
    expect(checkNumbers(`${Math.round(v / 10000)} 万`, allowed).passed).toBe(true)
    expect(checkNumbers(`${Math.round(v).toLocaleString('en-US')} 元`, allowed).passed).toBe(true)
  })
})
