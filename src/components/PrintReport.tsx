// 打印专用：不管当前在哪一页，打印都输出一页 A4 汇总
import { CATEGORIES, MODELS, PLATFORMS, label } from '../data/options'
import { formatMetric } from '../engine/format'
import type { DiagnosisResult, Profile } from '../engine/types'
import { Roadmap } from './Roadmap'
import { ASSUMPTION_NOTE, LABEL_META, MODE_TEXT } from './ui'

export function PrintReport({ result, profile, proposal }: { result: DiagnosisResult; profile: Profile; proposal: string }) {
  const t = result.totals
  const rows = [...result.processes].sort((a, b) => a.rank - b.rank)
  const f = (m: { value: number; unit: string }) => formatMetric(m.value, m.unit)
  return (
    <div className="hidden text-slate-900 print:block">
      <div className="flex items-baseline justify-between border-b border-slate-300 pb-1">
        <h1 className="text-[15px] font-semibold">{profile.name} · AI 赋能诊断</h1>
        <span className="text-[9px] text-slate-500">
          {profile.platforms.map((p) => label(PLATFORMS, p)).join(' + ')} · {label(CATEGORIES, profile.category)} · {label(MODELS, profile.model)} · SKU {profile.skuCount}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-2">
        {[
          ['年化总价值', f(t.agentTotal)],
          ['业务损失减少', f(t.agentBusiness)],
          ['人力节省', f(t.agentLabor)],
          ['增收潜力（未计入）', f(t.agentUpside)],
        ].map(([k, v]) => (
          <div key={k} className="rounded border border-slate-300 p-1.5">
            <div className="text-[9px] text-slate-500">{k}</div>
            <div className="text-[16px] font-semibold tabular-nums">{v}</div>
          </div>
        ))}
      </div>

      <table className="mt-2 w-full text-left text-[10.5px]">
        <thead>
          <tr className="border-b border-slate-300 text-slate-500">
            <th className="py-0.5 pr-1">#</th>
            <th className="py-0.5 pr-1">环节</th>
            <th className="py-0.5 pr-1">结论</th>
            <th className="py-0.5 pr-1 text-right">业务损失减少</th>
            <th className="py-0.5 pr-1 text-right">人力节省</th>
            <th className="py-0.5 pr-1 text-right">年化总价值</th>
            <th className="py-0.5 pr-1 text-right">可行性</th>
            <th className="py-0.5">实施方式</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-b border-slate-100">
              <td className="py-0.5 pr-1 tabular-nums">{r.rank}</td>
              <td className="py-0.5 pr-1 font-medium">{r.name}</td>
              <td className="py-0.5 pr-1" style={{ color: LABEL_META[r.label].dot }}>
                {LABEL_META[r.label].text}
              </td>
              <td className="py-0.5 pr-1 text-right tabular-nums">{f(r.businessGain)}</td>
              <td className="py-0.5 pr-1 text-right tabular-nums">{f(r.laborSaving)}</td>
              <td className="py-0.5 pr-1 text-right font-semibold tabular-nums">{f(r.totalValue)}</td>
              <td className="py-0.5 pr-1 text-right tabular-nums">{f(r.feasibility)}</td>
              <td className="py-0.5">{MODE_TEXT[r.mode]}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mb-1 mt-2 text-[11px] font-semibold">90 天路线图</h2>
      <Roadmap result={result} compact />

      {proposal && (
        <>
          <h2 className="mb-1 mt-2 text-[11px] font-semibold">一页方案</h2>
          <p className="whitespace-pre-wrap text-[11px] leading-normal">{proposal}</p>
        </>
      )}
      <p className="mt-2 text-[8px] text-slate-400">金额由确定性规则计算，系数为{ASSUMPTION_NOTE}。</p>
    </div>
  )
}
