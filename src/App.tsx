import { useCallback, useMemo, useState } from 'react'
import { DEFAULT_ASSUMPTIONS, type Assumptions } from './data/assumptions'
import { CATEGORIES, GMV_BANDS, MODELS, PLATFORMS, REGIONS, label } from './data/options'
import { PRESETS } from './data/presets'
import { diagnose } from './engine/score'
import type { ProcessId, Profile } from './engine/types'
import { AssumptionsPanel } from './components/AssumptionsPanel'
import { CalcDrawer, ProcessDrawer } from './components/Drawers'
import { ProcessMap } from './components/ProcessMap'
import { ProfileForm } from './components/ProfileForm'
import { ProposalPanel } from './components/ProposalPanel'
import { RoiTable } from './components/RoiTable'
import { Roadmap } from './components/Roadmap'
import { ValueMatrix } from './components/ValueMatrix'
import { ASSUMPTION_NOTE, type CalcTarget, Card, LabelBadge, Num, UiContext } from './components/ui'

export default function App() {
  const [profile, setProfile] = useState<Profile>(PRESETS[1].profile)
  const [activePreset, setActivePreset] = useState<string | null>('B')
  const [assumptions, setAssumptions] = useState<Assumptions>(DEFAULT_ASSUMPTIONS)
  const [formOpen, setFormOpen] = useState(true)
  const [mobileFormOpen, setMobileFormOpen] = useState(false)
  const [calc, setCalc] = useState<CalcTarget | null>(null)
  const [proc, setProc] = useState<ProcessId | null>(null)

  const result = useMemo(() => diagnose(profile, assumptions), [profile, assumptions])
  const byId = useMemo(() => Object.fromEntries(result.processes.map((r) => [r.id, r])), [result])

  const ui = useMemo(() => ({ openCalc: setCalc, openProcess: setProc }), [])
  const closeCalc = useCallback(() => setCalc(null), [])
  const closeProc = useCallback(() => setProc(null), [])

  const onPreset = (id: 'A' | 'B' | 'C') => {
    setProfile(structuredClone(PRESETS.find((p) => p.id === id)!.profile))
    setActivePreset(id)
    setMobileFormOpen(false)
  }
  const onChange = (p: Profile) => {
    setProfile(p)
    setActivePreset(null)
  }

  const form = <ProfileForm profile={profile} onChange={onChange} activePreset={activePreset} onPreset={onPreset} />
  const summaryLine = `${profile.platforms.map((p) => label(PLATFORMS, p)).join(' + ') || '未选平台'} · ${
    profile.regions.map((r) => label(REGIONS, r)).join('/') || '未选站点'
  } · ${label(CATEGORIES, profile.category)} · ${label(MODELS, profile.model)} · SKU ${profile.skuCount} · 年 GMV ${label(GMV_BANDS, profile.gmvBand)}`

  return (
    <UiContext.Provider value={ui}>
      <div className="min-h-screen bg-slate-100 text-slate-800 print:bg-white">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur print:static print:border-0">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 print:px-0 print:py-1">
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">跨境电商企业 AI 赋能诊断器</h1>
              <p className="hidden text-xs text-slate-500 sm:block print:block">
                售前诊断 · 数字全部由确定性规则计算，LLM 只写文字 · 基准数据为{ASSUMPTION_NOTE}
              </p>
            </div>
            <div className="flex shrink-0 gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setFormOpen((v) => !v)}
                className="hidden rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 lg:block"
              >
                {formOpen ? '收起画像' : '展开画像'}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
              >
                打印 / 导出 PDF
              </button>
            </div>
          </div>
        </header>

        <div className="mx-auto flex max-w-[1440px] gap-5 px-4 py-5 print:block print:p-0">
          {formOpen && (
            <aside className="hidden w-[340px] shrink-0 lg:block print:hidden">
              <div className="sticky top-[76px] max-h-[calc(100vh-96px)] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <h2 className="mb-3 text-sm font-semibold text-slate-900">客户画像</h2>
                {form}
              </div>
            </aside>
          )}

          <main className="min-w-0 flex-1 space-y-5 print:space-y-1.5">
            {/* 手机/平板：画像折叠在顶部 */}
            <div className="rounded-xl border border-slate-200 bg-white shadow-sm lg:hidden print:hidden">
              <button
                type="button"
                onClick={() => setMobileFormOpen((v) => !v)}
                className="flex w-full items-center justify-between gap-2 p-4 text-left"
                aria-expanded={mobileFormOpen}
              >
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-slate-900">客户画像：{profile.name}</span>
                  <span className="block truncate text-xs text-slate-500">{summaryLine}</span>
                </span>
                <span className="shrink-0 text-xs text-indigo-700">{mobileFormOpen ? '收起' : '编辑 / 换示例'}</span>
              </button>
              {mobileFormOpen && <div className="border-t border-slate-100 p-4">{form}</div>}
            </div>

            <Card title={`诊断结论：${profile.name}`} subtitle={summaryLine}>
              <p className="-mt-2 mb-3 hidden text-[9px] text-slate-500 print:block">{summaryLine}</p>
              <div className="grid gap-3 sm:grid-cols-3 print:grid-cols-3 print:gap-1">
                <div className="rounded-lg bg-emerald-50 p-3 print:p-1">
                  <div className="text-xs text-emerald-800">建议自建 Agent 的年节省合计</div>
                  <div className="mt-1 text-2xl font-semibold text-emerald-900 print:text-base">
                    <Num m={result.totals.agentSaving} title="建议自建 Agent 的年节省合计" />
                  </div>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 print:p-1">
                  <div className="text-xs text-slate-600">10 个环节的建议</div>
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                    <span>
                      <LabelBadge label="agent" /> {result.totals.agentCount}
                    </span>
                    <span>
                      <LabelBadge label="official" /> {result.totals.officialCount}
                    </span>
                    <span>
                      <LabelBadge label="defer" /> {result.totals.deferCount}
                    </span>
                  </div>
                </div>
                <div className="rounded-lg bg-indigo-50 p-3 print:p-1">
                  <div className="text-xs text-indigo-800">首选 3 个环节</div>
                  <ol className="mt-1 space-y-0.5 text-sm">
                    {result.top3.map((id, i) => (
                      <li key={id} className="flex items-baseline justify-between gap-2">
                        <button type="button" onClick={() => setProc(id)} className="truncate text-left font-medium text-indigo-950 hover:underline">
                          {i + 1}. {byId[id].name}
                        </button>
                        <span className="text-xs text-indigo-800">
                          <Num m={byId[id].annualSaving} title={`${byId[id].name} · 自建增量年节省`} />
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </Card>

            <ProcessMap result={result} />

            <div className="grid gap-5 2xl:grid-cols-2 print:block [&>*]:min-w-0">
              <div className="print:hidden">
                <ValueMatrix result={result} />
              </div>
              <RoiTable result={result} />
            </div>

            <Roadmap result={result} />

            <ProposalPanel key={JSON.stringify([profile, assumptions])} result={result} profile={profile} />

            <AssumptionsPanel value={assumptions} onChange={setAssumptions} />

            <footer className="pb-6 text-center text-xs text-slate-400 print:pb-0 print:text-[8px]">
              环节骨架参考开源项目 ecom-agent-skills（MIT）七阶段，补充客服售后、库存补货、财务对账。所有基准数据为{ASSUMPTION_NOTE}。
            </footer>
          </main>
        </div>

        {proc && <ProcessDrawer id={proc} result={result} profile={profile} onClose={closeProc} />}
        {calc && <CalcDrawer target={calc} onClose={closeCalc} />}
      </div>
    </UiContext.Provider>
  )
}
