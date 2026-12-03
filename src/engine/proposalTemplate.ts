// 一页方案：结构化事实（传给 LLM）+ 本地模板（没配 key 或调用失败时兜底）
// 两者用的数字都来自同一份诊断结果、同一套格式化函数，保证能通过数字校验。

import { CATEGORIES, COVERAGE_SOURCE_LABEL, MODELS, PLATFORMS, label, storeWhere } from '../data/options'
import { PROCESS_MAP } from '../data/processes'
import { pct, wan } from './format'
import type { DiagnosisResult, Profile } from './types'

export interface ProposalFacts {
  client: string
  profile: string
  dataFoundation: string
  /** 客户自己说的痛点，原文 */
  customPains: string[]
  totalValue: string
  laborSaving: string
  businessGain: string
  upside: string
  agentCount: number
  coveredCount: number
  top: {
    name: string
    total: string
    labor: string
    business: string
    mode: string
    weeks: string
    gates: string
    deliverable: string
    aiRatio: string
  }[]
  covered: { name: string; source: string }[]
  deferred: { name: string; reason: string }[]
  roadmap: { phase: string; days: string; items: string[] }[]
}

const MODE_TEXT = { auto: 'AI 自动执行 + 人工抽检', suggest: 'AI 出建议 + 人审批', covered: '用现有工具', defer: '暂缓' }

export function buildFacts(result: DiagnosisResult, profile: Profile): ProposalFacts {
  const byId = Object.fromEntries(result.processes.map((r) => [r.id, r]))
  const top = result.top3.map((id) => {
    const r = byId[id]
    return {
      name: r.name,
      total: wan(r.totalValue.value),
      labor: wan(r.laborSaving.value),
      business: wan(r.businessGain.value),
      mode: MODE_TEXT[r.mode],
      weeks: `${r.launchWeeks.value} 周`,
      gates: r.humanGates.join('、'),
      deliverable: PROCESS_MAP[id].deliverable.form,
      aiRatio: pct(r.aiRatio.value),
    }
  })
  const covered = result.processes
    .filter((r) => r.label === 'covered')
    .map((r) => ({ name: r.name, source: COVERAGE_SOURCE_LABEL[r.coverageSource] }))
  const deferred = result.processes
    .filter((r) => r.label === 'defer')
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 2)
    .map((r) => ({
      name: r.name,
      reason: r.feasibility.value < 0.6 ? '数据还没就绪，先做数据底座' : '价值排在后面，季度复评',
    }))
  const t = result.totals
  return {
    client: profile.name,
    profile: `${profile.platforms.map((p) => label(PLATFORMS, p)).join(' + ')}，${label(CATEGORIES, profile.category)}，${label(MODELS, profile.model)}，SKU ${profile.skuCount}`,
    dataFoundation: `${
      profile.data.orderStore === profile.data.inventoryStore
        ? `订单和库存都${storeWhere(profile.data.orderStore)}`
        : `订单${storeWhere(profile.data.orderStore)}、库存${storeWhere(profile.data.inventoryStore)}`
    }${profile.data.metricOwner ? '' : '，利润口径没人负责'}`,
    customPains: (profile.customPains ?? []).map((c) => c.text.trim()).filter(Boolean),
    totalValue: wan(t.agentTotal.value),
    laborSaving: wan(t.agentLabor.value),
    businessGain: wan(t.agentBusiness.value),
    upside: wan(t.agentUpside.value),
    agentCount: t.agentCount,
    coveredCount: t.coveredCount,
    top,
    covered,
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
    `${f.client}的诊断结论：先在 ${f.agentCount} 个环节自建 Agent，预计每年创造价值 ${f.totalValue}元，其中业务损失减少 ${f.businessGain}元、人力节省 ${f.laborSaving}元。`,
  )
  if (f.top.length) {
    lines.push(`首选：${f.top.map((t) => `${t.name}（年化 ${t.total}元，${t.mode}，约 ${t.weeks}上线）`).join('；')}。`)
  }
  if (f.covered.length) {
    lines.push(`${f.covered.map((o) => `${o.name}（${o.source}）`).join('、')}已经有工具覆盖，先用起来，不重复建设。`)
  }
  if (f.customPains.length) {
    lines.push(`您提到的“${f.customPains.join('”“')}”已并入对应环节一起解决。`)
  }
  lines.push(`数据现状：${f.dataFoundation}，第二阶段先补这块。`)
  lines.push(
    `90 天节奏：${f.roadmap.map((r) => `${r.days}${r.phase}`).join(' → ')}。所有动钱的动作（改价、预算、采购、退款）由人审批，AI 全程留痕可审计。`,
  )
  return lines.join('\n')
}
