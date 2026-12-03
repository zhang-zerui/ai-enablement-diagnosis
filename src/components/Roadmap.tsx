import type { DiagnosisResult } from '../engine/types'

export function Roadmap({ result, compact = false }: { result: DiagnosisResult; compact?: boolean }) {
  return (
    <div className={`grid gap-4 md:grid-cols-3 ${compact ? 'gap-2 md:gap-2' : ''}`}>
      {result.roadmap.map((ph, i) => (
        <div key={ph.key} className={`rounded-xl border border-slate-200 bg-white ${compact ? 'p-2' : 'p-5'}`}>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className={`font-semibold text-slate-900 ${compact ? 'text-[11px]' : 'text-base'}`}>
              <span className="text-indigo-600">{i + 1}</span> {ph.title}
            </h3>
            <span className={`text-slate-400 ${compact ? 'text-[9px]' : 'text-xs'}`}>{ph.days}</span>
          </div>
          {!compact && <p className="mt-2 text-sm leading-relaxed text-slate-500">{ph.goal}</p>}
          <ul className={compact ? 'mt-1 space-y-1' : 'mt-4 space-y-3'}>
            {ph.items.length === 0 && <li className="text-xs text-slate-400">本阶段无交付</li>}
            {ph.items.map((it, j) => (
              <li key={j} className={`border-l-2 border-indigo-100 ${compact ? 'pl-1.5 text-[10px] leading-snug' : 'pl-3 text-sm'}`}>
                <div className="font-medium text-slate-900">{it.name}</div>
                <div className={`text-slate-600 ${compact ? '' : 'mt-0.5'}`}>{it.deliverable}</div>
                <div className={`text-slate-400 ${compact ? '' : 'mt-0.5 text-xs'}`}>验收：{it.kpi}</div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
