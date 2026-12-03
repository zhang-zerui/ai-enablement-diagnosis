import type { DiagnosisResult } from '../engine/types'
import { Card, LABEL_META, LabelTag, Num, useUi } from './ui'

/** AI 改造地图：10 个环节按业务流程排开；左侧色条 = 标签，条形长度 = 年化总价值 */
export function ProcessMap({ result }: { result: DiagnosisResult }) {
  const { openProcess } = useUi()
  const nodes = [...result.processes].sort((a, b) => a.order - b.order)
  const maxV = Math.max(...nodes.map((n) => n.totalValue.value), 1)

  return (
    <Card
      title="AI 改造地图"
      subtitle="按业务流程排开 10 个环节。条形长度 = 年化总价值；点环节看完整计算过程"
      right={
        <div className="flex flex-wrap gap-3">
          {(['agent', 'covered', 'defer'] as const).map((l) => (
            <LabelTag key={l} label={l} />
          ))}
        </div>
      }
    >
      <ol className="grid gap-2 sm:grid-cols-2">
        {nodes.map((n) => (
          <li key={n.id}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => openProcess(n.id)}
              onKeyDown={(e) => e.key === 'Enter' && openProcess(n.id)}
              className="group relative flex cursor-pointer items-center gap-3 overflow-hidden rounded-lg border border-slate-200 py-2.5 pl-4 pr-3 transition hover:border-indigo-300"
            >
              <span className="absolute inset-y-0 left-0 w-1" style={{ background: LABEL_META[n.label].dot }} />
              <span className="w-6 shrink-0 text-xs tabular-nums text-slate-400">{String(n.order).padStart(2, '0')}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-slate-900 group-hover:text-indigo-700">{n.name}</span>
                  <span className="shrink-0 text-sm text-slate-700">
                    <Num m={n.totalValue} title={`${n.name} · 年化总价值`} />
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full" style={{ width: `${Math.max(2, (n.totalValue.value / maxV) * 100)}%`, background: LABEL_META[n.label].dot, opacity: 0.7 }} />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2">
                  <LabelTag label={n.label} />
                  <span className="text-xs tabular-nums text-slate-400">优先级第 {n.rank}</span>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  )
}
