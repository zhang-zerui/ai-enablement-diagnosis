import type { DiagnosisResult } from '../engine/types'
import { Card } from './ui'

const TONE = {
  quick: 'border-emerald-500',
  data: 'border-indigo-500',
  agent: 'border-violet-500',
} as const

export function Roadmap({ result }: { result: DiagnosisResult }) {
  return (
    <Card title="90 天路线图" subtitle="速赢 → 数据打通 → 智能体闭环；每段列出交付物和验收指标">
      <div className="grid gap-3 md:grid-cols-3 print:grid-cols-3 print:gap-1">
        {result.roadmap.map((ph, i) => (
          <div key={ph.key} className={`rounded-lg border-t-4 bg-slate-50 p-3 print:p-1 ${TONE[ph.key]}`}>
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-semibold text-slate-900 print:text-[10px]">
                {i + 1}. {ph.title}
              </h3>
              <span className="text-xs text-slate-500 print:text-[9px]">{ph.days}</span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600 print:hidden">{ph.goal}</p>
            <ul className="mt-2 space-y-2 print:mt-1 print:space-y-0.5">
              {ph.items.length === 0 && <li className="text-xs text-slate-400">本阶段无交付</li>}
              {ph.items.map((it, j) => (
                <li key={j} className="rounded-md bg-white p-2 text-xs ring-1 ring-slate-200 print:p-1 print:text-[8.5px]">
                  <div className="font-medium text-slate-900">{it.name}</div>
                  <div className="mt-0.5 text-slate-600">交付：{it.deliverable}</div>
                  <div className="mt-0.5 text-emerald-700">验收：{it.kpi}</div>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Card>
  )
}
