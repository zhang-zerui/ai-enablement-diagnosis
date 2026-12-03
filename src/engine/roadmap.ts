// 90 天路线图：速赢 → 数据打通 → 智能体闭环
// 排期规则（确定性）：
//   第 1–30 天 速赢：用官方工具的环节直接开通配置；建议自建、风险非高、上线 ≤ 4 周的环节先上
//   第 31–60 天 数据打通：先搭数据底座，再上其余风险非高的自建环节
//   第 61–90 天 智能体闭环：资损高的环节以“AI 出建议 + 人审批”上线，复盘结论回流

import { ERPS, label } from '../data/options'
import { PROCESS_MAP } from '../data/processes'
import { pct } from './format'
import type { ProcessDef, ProcessResult, Profile, RoadmapPhase } from './types'

export function buildRoadmap(results: ProcessResult[], profile: Profile, processes: ProcessDef[]): RoadmapPhase[] {
  const defs = Object.fromEntries(processes.map((p) => [p.id, p])) as typeof PROCESS_MAP
  const byRank = [...results].sort((a, b) => a.rank - b.rank)
  const kpiOf = (r: ProcessResult) => defs[r.id].kpi.replace('{ratio}', pct(r.aiRatio.value))

  const official = byRank.filter((r) => r.label === 'official')
  const agents = byRank.filter((r) => r.label === 'agent')
  const quick = agents.filter((r) => r.mode === 'auto' && r.launchWeeks.value <= 4)
  const data = agents.filter((r) => r.mode === 'auto' && r.launchWeeks.value > 4)
  const loop = agents.filter((r) => r.mode === 'suggest')

  const foundation =
    profile.erp === 'none'
      ? {
          name: '数据底座',
          deliverable: '多平台后台定时导数 + 字段归一 + 统一 SKU 主键（暂不上 ERP 也能跑）',
          kpi: '各平台订单、库存、广告数据 T+1 自动入库',
        }
      : {
          name: '数据底座',
          deliverable: `打通 ${label(ERPS, profile.erp)} 与各平台、广告后台接口，按企业口径建指标字典`,
          kpi: '核心指标口径统一，人工导表次数归零',
        }

  return [
    {
      key: 'quick',
      title: '速赢',
      days: '第 1–30 天',
      goal: '先用免费的官方工具吃到红利，再上见效最快的 Agent，让老板一个月内看到结果',
      items: [
        ...official.map((r) => ({
          processId: r.id,
          name: r.name,
          deliverable: `开通并配置官方工具：${firstFeature(defs[r.id], profile)}`,
          kpi: '团队使用率 100%，不再重复建设',
        })),
        ...quick.map((r) => ({ processId: r.id, name: r.name, deliverable: defs[r.id].deliverable.form, kpi: kpiOf(r) })),
      ],
    },
    {
      key: 'data',
      title: '数据打通',
      days: '第 31–60 天',
      goal: '把分散在各平台、ERP、广告后台的数据按企业口径打通，这是官方工具做不了的部分',
      items: [
        foundation,
        ...data.map((r) => ({ processId: r.id, name: r.name, deliverable: defs[r.id].deliverable.form, kpi: kpiOf(r) })),
      ],
    },
    {
      key: 'agent',
      title: '智能体闭环',
      days: '第 61–90 天',
      goal: '动钱的环节上线 Agent，但只出建议、人审批后执行，全程留痕可审计',
      items: [
        ...loop.map((r) => ({
          processId: r.id,
          name: r.name,
          deliverable: `${defs[r.id].deliverable.form}；审批点：${r.humanGates.join('、')}`,
          kpi: kpiOf(r),
        })),
        {
          name: '复盘回流',
          deliverable: '每周把复盘结论回写到选品参数、素材方向和补货计划，把企业自己的打法固化成 Agent 规则',
          kpi: '每条 Agent 建议都有审批记录和执行结果',
        },
      ],
    },
  ]
}

function firstFeature(def: ProcessDef, profile: Profile) {
  for (const pl of profile.platforms) {
    const cov = def.officialCoverage.byPlatform[pl]
    if (cov && cov.level !== 'none') return cov.feature
  }
  return def.officialCoverage.summary
}
