import type { DiagnosisResult } from '../engine/types'
import { Card, LabelBadge, MODE_TEXT, Num, useUi } from './ui'

export function RoiTable({ result }: { result: DiagnosisResult }) {
  const { openProcess } = useUi()
  const rows = [...result.processes].sort((a, b) => a.rank - b.rank)
  return (
    <Card title="ROI 表" subtitle="按优先级排序；所有数字可点开看计算过程">
      <div className="-mx-4 overflow-x-auto px-4 sm:-mx-5 sm:px-5 print:mx-0 print:overflow-visible print:px-0">
        <table className="w-full min-w-[760px] text-left text-sm print:min-w-0 print:text-[9px]">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 print:text-[9px]">
              <th className="py-2 pr-2 font-medium">#</th>
              <th className="py-2 pr-2 font-medium">环节</th>
              <th className="py-2 pr-2 text-right font-medium">年节省</th>
              <th className="py-2 pr-2 text-right font-medium">优先级</th>
              <th className="py-2 pr-2 font-medium">建议实施方式</th>
              <th className="py-2 pr-2 font-medium">需人审批的动作</th>
              <th className="py-2 text-right font-medium">上线周期</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-b border-slate-100 align-top last:border-0">
                <td className="py-2 pr-2 tabular-nums text-slate-500">{r.rank}</td>
                <td className="py-2 pr-2">
                  <button type="button" onClick={() => openProcess(r.id)} className="text-left font-medium text-slate-900 hover:text-indigo-700">
                    {r.name}
                  </button>
                  <div className="mt-0.5 print:hidden">
                    <LabelBadge label={r.label} />
                  </div>
                </td>
                <td className="py-2 pr-2 text-right tabular-nums">
                  <Num m={r.annualSaving} title={`${r.name} · 自建增量年节省`} />
                </td>
                <td className="py-2 pr-2 text-right tabular-nums">
                  <Num m={r.priority} title={`${r.name} · 优先级指数`} />
                </td>
                <td className="py-2 pr-2 text-slate-700">{MODE_TEXT[r.mode]}</td>
                <td className="py-2 pr-2 text-xs text-slate-600 print:text-[9px]">{r.humanGates.join('、')}</td>
                <td className="py-2 text-right tabular-nums">
                  {r.label === 'defer' ? <span className="text-slate-400">—</span> : <Num m={r.launchWeeks} title={`${r.name} · 预计上线周期`} />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}
