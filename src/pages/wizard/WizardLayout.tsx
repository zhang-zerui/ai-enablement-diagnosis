import type { ReactNode } from 'react'
import { Button } from '../../components/ui'

export const WIZARD_STEPS = [
  { key: 'profile', title: '企业画像', desc: '卖哪些平台、什么模式、多大规模、团队多少人' },
  { key: 'pains', title: '业务痛点', desc: '老板最头疼的地方，以及几个关键经营指标' },
  { key: 'systems', title: '系统与数据', desc: '数据放在哪、能不能取出来，已经在用哪些工具' },
] as const
export type StepKey = (typeof WIZARD_STEPS)[number]['key']

export function WizardLayout({
  step,
  onStep,
  onBack,
  onNext,
  nextLabel,
  nextDisabled,
  children,
}: {
  step: StepKey
  onStep: (k: StepKey) => void
  onBack: () => void
  onNext: () => void
  nextLabel: string
  nextDisabled?: boolean
  children: ReactNode
}) {
  const idx = WIZARD_STEPS.findIndex((s) => s.key === step)
  const cur = WIZARD_STEPS[idx]
  return (
    <div className="mx-auto max-w-3xl px-4 pb-32 pt-8 sm:px-6">
      <ol className="grid grid-cols-3 gap-2">
        {WIZARD_STEPS.map((s, i) => {
          const state = i < idx ? 'done' : i === idx ? 'current' : 'todo'
          return (
            <li key={s.key}>
              <button type="button" onClick={() => onStep(s.key)} className="w-full text-left">
                <div className={`h-1 rounded-full ${state === 'todo' ? 'bg-slate-200' : 'bg-indigo-600'}`} />
                <div className={`mt-2 text-xs sm:text-sm ${state === 'current' ? 'font-semibold text-slate-900' : 'text-slate-500'}`}>
                  <span className="tabular-nums">{i + 1}.</span> {s.title}
                </div>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="mb-6 mt-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{cur.title}</h1>
        <p className="mt-1.5 text-sm text-slate-500">{cur.desc}</p>
      </div>

      <div className="space-y-5">{children}</div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Button variant="ghost" onClick={onBack}>
            {idx === 0 ? '返回首页' : '上一步'}
          </Button>
          <span className="text-xs text-slate-400">第 {idx + 1} / 3 步 · 自动保存</span>
          <Button variant="primary" onClick={onNext} disabled={nextDisabled}>
            {nextLabel}
          </Button>
        </div>
      </div>
    </div>
  )
}
