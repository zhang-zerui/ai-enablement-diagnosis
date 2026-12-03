import type { ReactNode } from 'react'
import { Button } from '../../components/ui'

export const REPORT_TABS = [
  { key: 'overview', title: '总览', desc: '结论和首选环节' },
  { key: 'map', title: '改造地图', desc: '10 个环节怎么分' },
  { key: 'detail', title: '环节明细', desc: '每个环节的账' },
  { key: 'roadmap', title: '90 天路线图', desc: '分三段落地' },
  { key: 'proposal', title: '一页方案', desc: '生成、校验、导出' },
  { key: 'assumptions', title: '假设与口径', desc: '系数和指标' },
] as const
export type TabKey = (typeof REPORT_TABS)[number]['key']

export function ReportLayout({
  tab,
  client,
  onTab,
  onEdit,
  onPrint,
  children,
}: {
  tab: TabKey
  client: string
  onTab: (k: TabKey) => void
  onEdit: () => void
  onPrint: () => void
  children: ReactNode
}) {
  const idx = REPORT_TABS.findIndex((t) => t.key === tab)
  const next = REPORT_TABS[idx + 1]
  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-slate-400">诊断报告</div>
          <div className="truncate text-lg font-semibold text-slate-900">{client || '未命名客户'}</div>
        </div>
        <div className="flex gap-2">
          <Button onClick={onEdit}>修改信息</Button>
          <Button onClick={onPrint}>打印 / 存 PDF</Button>
        </div>
      </div>

      <div className="lg:grid lg:grid-cols-[180px_1fr] lg:gap-8">
        <nav className="-mx-4 mb-6 overflow-x-auto px-4 lg:mx-0 lg:mb-0 lg:overflow-visible lg:px-0" aria-label="报告页">
          <ol className="flex gap-1 lg:sticky lg:top-20 lg:flex-col">
            {REPORT_TABS.map((t, i) => {
              const on = t.key === tab
              return (
                <li key={t.key} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => onTab(t.key)}
                    aria-current={on ? 'page' : undefined}
                    className={`w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition ${
                      on ? 'bg-white font-semibold text-slate-900 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                    }`}
                  >
                    <span className={`mr-2 tabular-nums ${on ? 'text-indigo-600' : 'text-slate-300'}`}>{i + 1}</span>
                    {t.title}
                    <span className="hidden text-xs font-normal text-slate-400 lg:mt-0.5 lg:block lg:pl-5">{t.desc}</span>
                  </button>
                </li>
              )
            })}
          </ol>
        </nav>

        <main className="min-w-0">
          {children}
          {next && (
            <div className="mt-8 flex justify-end">
              <Button variant="primary" onClick={() => onTab(next.key)}>
                下一页：{next.title} →
              </Button>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
