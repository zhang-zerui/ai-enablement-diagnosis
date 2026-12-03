import type { DiagnosisResult } from '../engine/types'
import { Card, LabelTag, MODE_TEXT, Num, useUi } from './ui'

export function RoiTable({ result }: { result: DiagnosisResult }) {
  const { openProcess } = useUi()
  const rows = [...result.processes].sort((a, b) => a.rank - b.rank)
  return (
    <Card title="环节明细" subtitle="按优先级排序。优先级 = 年化总价值 × 可行性 × (1 − 风险折扣)；所有数字可点开">
      <div className="-mx-5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500">
              <th className="py-2.5 pr-3 font-medium">#</th>
              <th className="py-2.5 pr-3 font-medium">环节</th>
              <th className="py-2.5 pr-3 text-right font-medium">业务损失减少</th>
              <th className="py-2.5 pr-3 text-right font-medium">人力节省</th>
              <th className="py-2.5 pr-3 text-right font-medium">年化总价值</th>
              <th className="py-2.5 pr-3 text-right font-medium">可行性</th>
              <th className="py-2.5 pr-3 font-medium">实施方式</th>
              <th className="py-2.5 text-right font-medium">上线</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 align-top last:border-0 hover:bg-slate-50/60">
                <td className="py-3 pr-3 tabular-nums text-slate-400">{r.rank}</td>
                <td className="py-3 pr-3">
                  <button type="button" onClick={() => openProcess(r.id)} className="text-left font-medium text-slate-900 hover:text-indigo-700">
                    {r.name}
                  </button>
                  <div className="mt-1">
                    <LabelTag label={r.label} />
                  </div>
                </td>
                <td className="py-3 pr-3 text-right">
                  <Num m={r.businessGain} title={`${r.name} · 业务损失减少`} />
                  {r.upside.value > 0 && (
                    <div className="mt-1 text-xs text-slate-400">
                      增收 <Num m={r.upside} title={`${r.name} · 增收潜力（不计入）`} /> 未计入
                    </div>
                  )}
                </td>
                <td className="py-3 pr-3 text-right">
                  <Num m={r.laborSaving} title={`${r.name} · 人力节省`} />
                </td>
                <td className="py-3 pr-3 text-right font-semibold text-slate-900">
                  <Num m={r.totalValue} title={`${r.name} · 年化总价值`} />
                </td>
                <td className="py-3 pr-3 text-right">
                  <Num m={r.feasibility} title={`${r.name} · 可行性`} />
                </td>
                <td className="py-3 pr-3 text-slate-600">
                  {MODE_TEXT[r.mode]}
                  {r.mode === 'suggest' && <div className="mt-1 text-xs text-slate-400">审批：{r.humanGates.join('、')}</div>}
                </td>
                <td className="py-3 text-right">
                  {r.label === 'defer' ? <span className="text-slate-300">—</span> : <Num m={r.launchWeeks} title={`${r.name} · 预计上线周期`} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
