// 一页方案：结构化事实（传给 LLM）+ 本地模板（没配 key 或调用失败时兜底）
// 两者用的数字都来自同一份诊断结果、同一套格式化函数，保证能通过数字校验。

import { CATEGORIES, MODELS, PLATFORMS, label } from '../data/options'
import { PROCESS_MAP } from '../data/processes'
import { pct, wan } from './format'
import type { DiagnosisResult, Profile } from './types'

export interface ProposalFacts {
  client: string
  profile: string
  totalAgentSaving: string
  agentCount: number
  officialCount: number
  top: { name: string; saving: string; mode: string; weeks: string; gates: string; deliverable: string; aiRatio: string }[]
  official: { name: string; feature: string }[]
  deferred: { name: string; reason: string }[]
  roadmap: { phase: string; days: string; items: string[] }[]
}

const MODE_TEXT = { auto: 'AI 自动执行 + 人工抽检', suggest: 'AI 出建议 + 人审批', official: '用官方工具', defer: '暂缓' }

export function buildFacts(result: DiagnosisResult, profile: Profile): ProposalFacts {
  const byId = Object.fromEntries(result.processes.map((r) => [r.id, r]))
  const top = result.top3.map((id) => {
    const r = byId[id]
    return {
      name: r.name,
      saving: wan(r.annualSaving.value),
      mode: MODE_TEXT[r.mode],
      weeks: `${r.launchWeeks.value} 周`,
      gates: r.humanGates.join('、'),
      deliverable: PROCESS_MAP[id].deliverable.form,
      aiRatio: pct(r.aiRatio.value),
    }
  })
  const official = result.processes
    .filter((r) => r.label === 'official')
    .map((r) => ({ name: r.name, feature: PROCESS_MAP[r.id].officialCoverage.summary }))
  const deferred = result.processes
    .filter((r) => r.label === 'defer')
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
    .map((r) => ({
      name: r.name,
      reason: r.feasibility.value < 0.6 ? '数据还没就绪，先做数据底座' : '价值排在后面，季度复评',
    }))
  return {
    client: profile.name,
    profile: `${profile.platforms.map((p) => label(PLATFORMS, p)).join(' + ')}，${label(CATEGORIES, profile.category)}，${label(MODELS, profile.model)}，SKU ${profile.skuCount}`,
    totalAgentSaving: wan(result.totals.agentSaving.value),
    agentCount: result.totals.agentCount,
    officialCount: result.totals.officialCount,
    top,
    official,
    deferred,
    roadmap: result.roadmap.map((ph) => ({
      phase: ph.title,
      days: ph.days,
      items: ph.items.map((i) => i.name),
    })),
  }
}

/** 本地模板方案，约 300 字 */
export function templateProposal(f: ProposalFacts): string {
  const lines: string[] = []
  lines.push(
    `${f.client}的诊断结论：先在 ${f.agentCount} 个环节自建 Agent，预计每年节省人力成本 ${f.totalAgentSaving}元。`,
  )
  if (f.top.length) {
    lines.push(
      `首选：${f.top.map((t) => `${t.name}（年省 ${t.saving}元，${t.mode}，约 ${t.weeks}上线）`).join('；')}。`,
    )
  }
  if (f.official.length) {
    lines.push(`${f.official.map((o) => o.name).join('、')}平台官方工具已大部分覆盖，直接用官方，不重复建设。`)
  }
  if (f.deferred.length) {
    lines.push(`暂缓：${f.deferred.map((d) => `${d.name}（${d.reason}）`).join('；')}。`)
  }
  lines.push(
    `90 天节奏：${f.roadmap.map((r) => `${r.days}${r.phase}`).join(' → ')}。所有动钱的动作（改价、预算、采购、退款）由人审批，AI 全程留痕可审计。`,
  )
  return lines.join('\n')
}
