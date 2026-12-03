// 90 天路线图：速赢 → 数据打通 → 智能体闭环
// 排期规则（确定性）：
//   第 1–30 天 速赢：已有工具覆盖的环节直接开通配置；建议自建、风险非高、上线 ≤ 4 周的环节先上
//   第 31–60 天 数据打通：先搭数据底座，再上其余风险非高的自建环节
//   第 61–90 天 智能体闭环：资损高的环节以“AI 出建议 + 人审批”上线，复盘结论回流

import { COVERAGE_SOURCE_LABEL, DATA_STORES, SAAS_TOOLS, label } from '../data/options'
import { PROCESS_MAP } from '../data/processes'
import { pct } from './format'
import type { ProcessDef, ProcessResult, Profile, RoadmapPhase } from './types'

export function buildRoadmap(results: ProcessResult[], profile: Profile, processes: ProcessDef[]): RoadmapPhase[] {
  const defs = Object.fromEntries(processes.map((p) => [p.id, p])) as typeof PROCESS_MAP
  const byRank = [...results].sort((a, b) => a.rank - b.rank)
  const kpiOf = (r: ProcessResult) => defs[r.id].kpi.replace('{ratio}', pct(r.aiRatio.value))

  const covered = byRank.filter((r) => r.label === 'covered')
  const agents = byRank.filter((r) => r.label === 'agent')
  const quick = agents.filter((r) => r.mode === 'auto' && r.launchWeeks.value <= 4)
  const data = agents.filter((r) => r.mode === 'auto' && r.launchWeeks.value > 4)
  const loop = agents.filter((r) => r.mode === 'suggest')

  // 数据底座按客户现状给不同的交付物
  const d = profile.data
  const weak = (x: string) => x === 'sheet' || x === 'platformOnly'
  const foundation = weak(d.orderStore) || weak(d.inventoryStore)
    ? {
        name: '数据底座',
        deliverable: `订单（${label(DATA_STORES, d.orderStore)}）和库存（${label(DATA_STORES, d.inventoryStore)}）先固定格式，各平台后台定时导数 + 字段归一 + 统一 SKU 主键，不上 ERP 也能跑`,
        kpi: '各平台订单、库存、广告数据 T+1 自动汇总',
      }
    : d.access !== 'api'
      ? {
          name: '数据底座',
          deliverable: `${label(DATA_STORES, d.orderStore)}定时导出自动入库，与各平台、广告后台数据按 SKU 合并`,
          kpi: '人工导表次数归零，数据 T+1 可用',
        }
      : {
          name: '数据底座',
          deliverable: `接口打通${label(DATA_STORES, d.orderStore)}与各平台、广告后台，按企业口径建指标字典`,
          kpi: '核心指标口径统一，跨平台数据日更',
        }
  const ownerWorkshop = d.metricOwner
    ? []
    : [
        {
          name: '口径定义工作坊',
          deliverable: '和老板、财务、运营一起定利润与费用口径（出厂价 / 结算价、头程分摊、广告分摊），指定口径负责人',
          kpi: '利润口径签字确认，后续变更有记录',
        },
      ]

  return [
    {
      key: 'quick',
      title: '速赢',
      days: '第 1–30 天',
      goal: '先把已经有的工具用起来，再上见效最快的 Agent，让老板一个月内看到结果',
      items: [
        ...covered.map((r) => ({
          processId: r.id,
          name: r.name,
          deliverable: `用好${COVERAGE_SOURCE_LABEL[r.coverageSource]}：${coveredFeature(defs[r.id], r, profile)}`,
          kpi: '团队使用率 100%，不再重复建设',
        })),
        ...quick.map((r) => ({ processId: r.id, name: r.name, deliverable: defs[r.id].deliverable.form, kpi: kpiOf(r) })),
      ],
    },
    {
      key: 'data',
      title: '数据打通',
      days: '第 31–60 天',
      goal: '把分散在各平台、内部系统、表格里的数据按企业口径打通，这是平台工具做不了的部分',
      items: [
        ...ownerWorkshop,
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

function coveredFeature(def: ProcessDef, r: ProcessResult, profile: Profile) {
  if (r.coverageSource === 'self') return '自研系统已覆盖，Agent 只做增强'
  if (r.coverageSource === 'saas' && def.saasCoverage) return label(SAAS_TOOLS, def.saasCoverage.tool)
  return firstFeature(def, profile)
}

function firstFeature(def: ProcessDef, profile: Profile) {
  for (const pl of profile.platforms) {
    const cov = def.officialCoverage.byPlatform[pl]
    if (cov && cov.level !== 'none') return cov.feature
  }
  return def.officialCoverage.summary
}
