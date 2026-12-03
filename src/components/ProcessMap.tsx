import type { DiagnosisResult } from '../engine/types'
import { Card, LABEL_META, LabelBadge, Num, useUi } from './ui'

/** AI 改造地图：10 个环节的横向流程链，底色深浅 = 优先级 */
export function ProcessMap({ result }: { result: DiagnosisResult }) {
  const { openProcess } = useUi()
  const nodes = [...result.processes].sort((a, b) => a.order - b.order)
  const maxP = Math.max(...nodes.map((n) => n.priority.value), 0.0001)

  return (
    <Card
      title="AI 改造地图"
      subtitle="10 个环节按业务流程排开，底色越深优先级越高；点节点看完整计算过程"
      right={
        <div className="flex flex-wrap gap-1.5 print:hidden">
          {(['agent', 'official', 'defer'] as const).map((l) => (
            <LabelBadge key={l} label={l} />
          ))}
        </div>
      }
    >
      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-5 xl:grid-cols-10 print:grid-cols-10 print:gap-1">
        {nodes.map((n) => {
          const t = n.priority.value / maxP
          const bg = `rgba(79, 70, 229, ${0.06 + 0.5 * t})`
          return (
            <li key={n.id} className="relative">
              <div
                role="button"
                tabIndex={0}
                onClick={() => openProcess(n.id)}
                onKeyDown={(e) => e.key === 'Enter' && openProcess(n.id)}
                className="flex h-full cursor-pointer flex-col gap-1.5 rounded-lg border p-2 transition hover:ring-2 hover:ring-indigo-400 print:p-1"
                style={{ background: bg, borderColor: LABEL_META[n.label].dot, borderWidth: n.label === 'agent' ? 2 : 1 }}
              >
                <div className="flex items-center justify-between gap-1 text-[11px] text-slate-600">
                  <span className="tabular-nums">{String(n.order).padStart(2, '0')}</span>
                  <span className={`rounded px-1 font-semibold tabular-nums ${n.rank <= 3 ? 'bg-slate-900 text-white' : 'text-slate-500'}`}>
                    #{n.rank}
                  </span>
                </div>
                <div className="text-[13px] font-semibold leading-tight text-slate-900 print:text-[10px]">{n.name}</div>
                <div className="text-xs text-slate-700 print:text-[9px]">
                  <Num m={n.annualSaving} title={`${n.name} · 自建增量年节省`} />
                  <span className="text-slate-500">/年</span>
                </div>
                <div className="mt-auto">
                  <LabelBadge label={n.label} />
                </div>
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
