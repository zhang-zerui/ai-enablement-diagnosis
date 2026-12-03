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
      className={`cursor-pointer whitespace-nowrap tabular-nums underline decoration-slate-300 decoration-dotted underline-offset-4 hover:text-indigo-600 hover:decoration-indigo-400 print:no-underline ${className}`}
    >
      {formatMetric(m.value, m.unit)}
    </button>
  )
}

export function Card({
  title,
  subtitle,
  children,
  className = '',
  right,
}: {
  title?: string
  subtitle?: string
  children: ReactNode
  className?: string
  right?: ReactNode
}) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white p-5 sm:p-6 ${className}`}>
      {(title || right) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-base font-semibold text-slate-900">{title}</h2>}
            {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      {children}
    </section>
  )
}

export function PageTitle({ title, desc, right }: { title: string; desc?: string; right?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {desc && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-slate-500">{desc}</p>}
      </div>
      {right}
    </div>
  )
}

export function Button({
  children,
  onClick,
  variant = 'secondary',
  disabled,
  className = '',
}: {
  children: ReactNode
  onClick?: () => void
  variant?: 'primary' | 'secondary' | 'ghost'
  disabled?: boolean
  className?: string
}) {
  const v = {
    primary: 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm',
    secondary: 'border border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50',
    ghost: 'text-slate-600 hover:bg-slate-100',
  }[variant]
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${v} ${className}`}
    >
      {children}
    </button>
  )
}

export const LABEL_META: Record<Label, { text: string; dot: string; tone: string }> = {
  agent: { text: '建议自建 Agent', dot: '#4f46e5', tone: 'text-indigo-700' },
  covered: { text: '用现有工具', dot: '#0ea5e9', tone: 'text-sky-700' },
  defer: { text: '暂缓', dot: '#94a3b8', tone: 'text-slate-500' },
}

/** 标签：彩色圆点 + 文字，不用底色徽章 */
export function LabelTag({ label, className = '' }: { label: Label; className?: string }) {
  const m = LABEL_META[label]
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${m.tone} ${className}`}>
      <span className="h-2 w-2 rounded-full" style={{ background: m.dot }} />
      {m.text}
    </span>
  )
}

export const MODE_TEXT = {
  auto: 'AI 自动执行 + 人工抽检',
  suggest: 'AI 出建议 + 人审批',
  covered: '先用现有工具',
  defer: '暂缓，季度复评',
} as const

export const ASSUMPTION_NOTE = '示例假设，可按客户实际调整'
