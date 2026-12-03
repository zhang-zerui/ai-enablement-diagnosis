import { useCallback, useEffect, useMemo, useState } from 'react'
import { useHashRoute } from './app/router'
import { useDraft } from './app/store'
import { CalcDrawer, ProcessDrawer } from './components/Drawers'
import { PrintReport } from './components/PrintReport'
import type { ProposalState } from './components/ProposalPanel'
import { type CalcTarget, UiContext } from './components/ui'
import { PRESETS } from './data/presets'
import { diagnose } from './engine/score'
import type { ProcessId, Profile } from './engine/types'
import { Home } from './pages/Home'
import { Overview } from './pages/report/Overview'
import { REPORT_TABS, ReportLayout, type TabKey } from './pages/report/ReportLayout'
import { AssumptionsPage, DetailPage, MapPage, ProposalPage, RoadmapPage } from './pages/report/pages'
import { Generating } from './pages/wizard/Generating'
import { StepPains } from './pages/wizard/StepPains'
import { StepProfile } from './pages/wizard/StepProfile'
import { StepSystems } from './pages/wizard/StepSystems'
import { WIZARD_STEPS, WizardLayout, type StepKey } from './pages/wizard/WizardLayout'

export default function App() {
  const [path, go] = useHashRoute()
  const [draft, setDraft, fresh] = useDraft()
  const { profile, assumptions } = draft
  const result = useMemo(() => diagnose(profile, assumptions), [profile, assumptions])

  const [calc, setCalc] = useState<CalcTarget | null>(null)
  const [proc, setProc] = useState<ProcessId | null>(null)
  const ui = useMemo(() => ({ openCalc: setCalc, openProcess: setProc }), [])

  // 方案文字跟着诊断走：输入变了就清空，避免旧文字配新数字
  const [proposal, setProposal] = useState<ProposalState>({ text: '', source: null })
  useEffect(() => setProposal({ text: '', source: null }), [result])

  const setProfile = (p: Profile) => setDraft((d) => ({ ...d, profile: p, presetId: null }))
  const print = () => window.print()
  const done = useCallback(() => go('/report/overview'), [go])

  const [, section, sub] = path.split('/')

  // 直达链接：#/demo/A、#/demo/B、#/demo/C 直接打开示例客户的报告（面试演示、截图用）
  useEffect(() => {
    if (section !== 'demo') return
    const pr = PRESETS.find((x) => x.id === sub)
    if (pr) setDraft((d) => ({ ...d, profile: structuredClone(pr.profile), ready: true, presetId: pr.id }))
    go(pr ? '/report/overview' : '/')
  }, [section, sub, go, setDraft])

  let page: React.ReactNode

  if (section === 'new' && WIZARD_STEPS.some((s) => s.key === sub)) {
    const step = sub as StepKey
    const i = WIZARD_STEPS.findIndex((s) => s.key === step)
    const last = i === WIZARD_STEPS.length - 1
    page = (
      <WizardLayout
        step={step}
        onStep={(k) => go(`/new/${k}`)}
        onBack={() => go(i === 0 ? '/' : `/new/${WIZARD_STEPS[i - 1].key}`)}
        onNext={() => {
          if (last) {
            setDraft((d) => ({ ...d, ready: true }))
            go('/generating')
          } else go(`/new/${WIZARD_STEPS[i + 1].key}`)
        }}
        nextLabel={last ? '生成诊断' : '下一步'}
        nextDisabled={step === 'profile' && profile.platforms.length === 0}
      >
        {step === 'profile' && <StepProfile p={profile} set={setProfile} />}
        {step === 'pains' && <StepPains p={profile} set={setProfile} a={assumptions} />}
        {step === 'systems' && <StepSystems p={profile} set={setProfile} />}
      </WizardLayout>
    )
  } else if (section === 'generating') {
    page = <Generating onDone={done} />
  } else if (section === 'report' && draft.ready) {
    const tab = (REPORT_TABS.some((t) => t.key === sub) ? sub : 'overview') as TabKey
    page = (
      <ReportLayout tab={tab} client={profile.name} onTab={(k) => go(`/report/${k}`)} onEdit={() => go('/new/profile')} onPrint={print}>
        {tab === 'overview' && <Overview result={result} profile={profile} a={assumptions} />}
        {tab === 'map' && <MapPage result={result} />}
        {tab === 'detail' && <DetailPage result={result} />}
        {tab === 'roadmap' && <RoadmapPage result={result} />}
        {tab === 'proposal' && <ProposalPage result={result} profile={profile} value={proposal} onChange={setProposal} />}
        {tab === 'assumptions' && (
          <AssumptionsPage
            profile={profile}
            a={assumptions}
            onAssumptions={(a) => setDraft((d) => ({ ...d, assumptions: a }))}
            onEditPains={() => go('/new/pains')}
          />
        )}
      </ReportLayout>
    )
  } else {
    page = (
      <Home
        hasDraft={draft.ready}
        onResume={() => go('/report/overview')}
        onStart={() => {
          setDraft(fresh())
          go('/new/profile')
        }}
        onPreset={(id) => {
          const pr = PRESETS.find((x) => x.id === id)!
          setDraft((d) => ({ ...d, profile: structuredClone(pr.profile), ready: true, presetId: id }))
          go('/report/overview')
        }}
      />
    )
  }

  const inReport = section === 'report' && draft.ready

  return (
    <UiContext.Provider value={ui}>
      <div className="min-h-screen bg-slate-50 print:hidden">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
            <button type="button" onClick={() => go('/')} className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 text-xs text-white">AI</span>
              <span className="hidden sm:inline">跨境电商 AI 赋能诊断器</span>
              <span className="sm:hidden">AI 赋能诊断</span>
            </button>
            {inReport && draft.presetId && <span className="text-xs text-slate-400">示例客户 {draft.presetId}</span>}
          </div>
        </header>
        {page}
      </div>
      {inReport && <PrintReport result={result} profile={profile} proposal={proposal.text} />}
      {proc && <ProcessDrawer id={proc} result={result} profile={profile} onClose={() => setProc(null)} />}
      {calc && <CalcDrawer target={calc} onClose={() => setCalc(null)} />}
    </UiContext.Provider>
  )
}
