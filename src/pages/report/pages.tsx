import { AssumptionsPanel } from '../../components/AssumptionsPanel'
import { ProcessMap } from '../../components/ProcessMap'
import { ProposalPanel, type ProposalState } from '../../components/ProposalPanel'
import { RoiTable } from '../../components/RoiTable'
import { Roadmap } from '../../components/Roadmap'
import { ValueMatrix } from '../../components/ValueMatrix'
import { Button, Card, PageTitle } from '../../components/ui'
import { BIZ_METRICS, metricDisplay } from '../../data/businessMetrics'
import { PAIN_DOMAINS, label } from '../../data/options'
import type { Assumptions } from '../../data/assumptions'
import { metricValue } from '../../engine/score'
import type { DiagnosisResult, Profile } from '../../engine/types'

export function MapPage({ result }: { result: DiagnosisResult }) {
  return (
    <>
      <PageTitle title="改造地图" desc="每个环节三选一：自建 Agent、用现有工具、暂缓。现有工具已经覆盖的不重复建设；数据不就绪或价值靠后的先放一放。" />
      <div className="space-y-5">
        <ProcessMap result={result} />
        <ValueMatrix result={result} />
      </div>
    </>
  )
}

export function DetailPage({ result }: { result: DiagnosisResult }) {
  return (
    <>
      <PageTitle title="环节明细" desc="业务损失减少 + 人力节省 = 年化总价值。点环节名看依赖数据、审批点和交付形态，点数字看公式和代入值。" />
      <RoiTable result={result} />
    </>
  )
}

export function RoadmapPage({ result }: { result: DiagnosisResult }) {
  return (
    <>
      <PageTitle title="90 天路线图" desc="先用好已有工具、上见效快的 Agent；再按企业口径打通数据；最后让动钱的环节以“AI 出建议、人审批”上线。" />
      <Roadmap result={result} />
    </>
  )
}

export function ProposalPage({
  result,
  profile,
  value,
  onChange,
}: {
  result: DiagnosisResult
  profile: Profile
  value: ProposalState
  onChange: (v: ProposalState) => void
}) {
  return (
    <>
      <PageTitle
        title="一页方案"
        desc="LLM 只把算好的结果写成给老板看的文字，不算任何数。生成后逐个核对文中数字，找不到出处的标红。打印时方案会和报告汇总排在同一页 A4。"
      />
      <ProposalPanel result={result} profile={profile} value={value} onChange={onChange} />
    </>
  )
}

export function AssumptionsPage({
  profile,
  a,
  onAssumptions,
  onEditPains,
}: {
  profile: Profile
  a: Assumptions
  onAssumptions: (a: Assumptions) => void
  onEditPains: () => void
}) {
  return (
    <>
      <PageTitle title="假设与口径" desc="报告里每个数都来自这里的系数和指标。客户说“我们没那么高”，当场改，报告实时重算。" />
      <div className="space-y-5">
        <Card
          title="业务指标"
          subtitle="算业务损失减少和增收潜力用。客户填了实际值用实际值，没填用基准 × 痛点档位"
          right={<Button onClick={onEditPains}>去第 2 步修改</Button>}
        >
          <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-3 font-medium">领域</th>
                  <th className="py-2 pr-3 font-medium">指标</th>
                  <th className="py-2 pr-3 text-right font-medium">基准</th>
                  <th className="py-2 pr-3 text-right font-medium">本次取值</th>
                  <th className="py-2 font-medium">来源</th>
                </tr>
              </thead>
              <tbody>
                {BIZ_METRICS.map((m) => {
                  const v = metricValue(m.id, profile, a)
                  return (
                    <tr key={m.id} className="border-b border-slate-100 last:border-0" title={m.why}>
                      <td className="py-2 pr-3 text-slate-400">{label(PAIN_DOMAINS, m.domain)}</td>
                      <td className="py-2 pr-3 text-slate-800">
                        {m.label}
                        {m.kind === 'lever' && <span className="ml-1.5 text-xs text-slate-400">顾问假设</span>}
                      </td>
                      <td className="py-2 pr-3 text-right tabular-nums text-slate-500">{metricDisplay(m, m.base)}</td>
                      <td className="py-2 pr-3 text-right font-medium tabular-nums text-slate-900">{metricDisplay(m, v.value)}</td>
                      <td className="py-2 text-xs text-slate-500">{v.source}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <AssumptionsPanel value={a} onChange={onAssumptions} />
      </div>
    </>
  )
}
