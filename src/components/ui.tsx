import { createContext, useContext, type ReactNode } from 'react'
import { formatMetric } from '../engine/format'
import type { Label, Metric, ProcessId } from '../engine/types'

export interface CalcTarget {
  title: string
  metric: Metric
}

interface UiCtx {
  openCalc: (t: CalcTarget) => void
  openProcess: (id: ProcessId) => void
}

export const UiContext = createContext<UiCtx>({ openCalc: () => {}, openProcess: () => {} })
export const useUi = () => useContext(UiContext)

/** 可点击的数字：点开看计算过程 */
export function Num({ m, title, className = '' }: { m: Metric; title: string; className?: string }) {
  const { openCalc } = useUi()
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        openCalc({ title, metric: m })
      }}
      title="点开看计算过程"
      className={`cursor-pointer whitespace-nowrap underline decoration-dotted decoration-slate-400 underline-offset-4 hover:text-indigo-700 hover:decoration-indigo-500 print:no-underline ${className}`}
    >
      {formatMetric(m.value, m.unit)}
    </button>
  )
}

export function Card({ title, subtitle, children, className = '', right }: { title: string; subtitle?: string; children: ReactNode; className?: string; right?: ReactNode }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5 print:break-inside-avoid print:border-slate-300 print:p-2 print:shadow-none ${className}`}>
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2 print:mb-1">
        <div>
          <h2 className="text-base font-semibold text-slate-900 print:text-sm">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 print:hidden">{subtitle}</p>}
        </div>
        {right}
      </div>
      {children}
    </section>
  )
}

export const LABEL_META: Record<Label, { text: string; cls: string; dot: string }> = {
  agent: { text: '建议自建 Agent', cls: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', dot: '#059669' },
  official: { text: '用官方工具', cls: 'bg-sky-50 text-sky-700 ring-sky-600/20', dot: '#0284c7' },
  defer: { text: '暂缓', cls: 'bg-slate-100 text-slate-600 ring-slate-500/20', dot: '#94a3b8' },
}

export function LabelBadge({ label }: { label: Label }) {
  const m = LABEL_META[label]
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-medium ring-1 ring-inset print:px-1 print:py-0 print:text-[8px] ${m.cls}`}>
      {m.text}
    </span>
  )
}

export const MODE_TEXT = {
  auto: 'AI 自动执行 + 人工抽检',
  suggest: 'AI 出建议 + 人审批',
  official: '直接用官方工具',
  defer: '暂缓，季度复评',
} as const

export const ASSUMPTION_NOTE = '示例假设，可按客户实际调整'
