import { useEffect, type ReactNode } from 'react'
import { COVERAGE_LABEL, PLATFORMS, RISK_LABEL, label, PAINS } from '../data/options'
import { PROCESS_MAP } from '../data/processes'
import { formatMetric } from '../engine/format'
import type { DiagnosisResult, ProcessId, Profile } from '../engine/types'
import { ASSUMPTION_NOTE, type CalcTarget, LabelBadge, MODE_TEXT, Num } from './ui'

function Sheet({ title, onClose, children, z = 40 }: { title: ReactNode; onClose: () => void; children: ReactNode; z?: number }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 print:hidden" style={{ zIndex: z }}>
      <div className="absolute inset-0 bg-slate-900/30" onClick={onClose} />
      <aside
        role="dialog"
        aria-modal="true"
        className="absolute inset-x-0 bottom-0 max-h-[85vh] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:inset-y-0 sm:left-auto sm:right-0 sm:max-h-none sm:w-[520px] sm:rounded-none"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="rounded-md px-2 py-1 text-slate-500 hover:bg-slate-100" aria-label="关闭">
            ✕
          </button>
        </div>
        {children}
      </aside>
    </div>
  )
}

export function CalcDrawer({ target, onClose }: { target: CalcTarget; onClose: () => void }) {
  const { metric } = target
  return (
    <Sheet title={target.title} onClose={onClose} z={60}>
      <div className="mb-4 rounded-lg bg-indigo-50 p-3">
        <div className="text-xs text-indigo-700">结果</div>
        <div className="text-2xl font-semibold tabular-nums text-indigo-900">{formatMetric(metric.value, metric.unit)}</div>
      </div>
      <ol className="space-y-3">
        {metric.steps.map((s, i) => (
          <li key={i} className="rounded-lg border border-slate-200 p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-sm font-medium text-slate-900">
                {i + 1}. {s.label}
              </span>
              <span className="text-sm tabular-nums text-slate-700">{formatMetric(s.value, s.unit)}</span>
            </div>
            <div className="mt-1 text-xs text-slate-500">公式：{s.formula}</div>
            <div className="mt-1 break-all font-mono text-xs text-slate-800">{s.detail}</div>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-xs text-slate-400">所有系数为{ASSUMPTION_NOTE}，可在“假设面板”中修改并实时重算。</p>
    </Sheet>
  )
}

export function ProcessDrawer({ id, result, profile, onClose }: { id: ProcessId; result: DiagnosisResult; profile: Profile; onClose: () => void }) {
  const r = result.processes.find((p) => p.id === id)!
  const d = PROCESS_MAP[id]
  const rows: [string, ReactNode][] = [
    ['每周人时', <Num m={r.weeklyHours} title={`${r.name} · 每周人时`} />],
    ['AI 可替代比例', <Num m={r.aiRatio} title={`${r.name} · AI 可替代比例`} />],
    ['时薪', <Num m={r.hourlyWage} title={`${r.name} · 时薪`} />],
    ['节省价值（未加权）', <Num m={r.rawSaving} title={`${r.name} · 节省价值`} />],
    ['痛点加权', <Num m={r.painMultiplier} title={`${r.name} · 痛点加权`} />],
    ['官方覆盖折扣', <Num m={r.officialDiscount} title={`${r.name} · 官方覆盖折扣`} />],
    ['自建增量年节省', <Num m={r.annualSaving} title={`${r.name} · 自建增量年节省`} className="font-semibold" />],
    ['可行性', <Num m={r.feasibility} title={`${r.name} · 可行性`} />],
    ['风险折扣', <Num m={r.riskDiscount} title={`${r.name} · 风险折扣`} />],
    ['优先级指数', <Num m={r.priority} title={`${r.name} · 优先级指数`} className="font-semibold" />],
    ['实施难度', <Num m={r.difficulty} title={`${r.name} · 实施难度`} />],
    ['预计上线周期', <Num m={r.launchWeeks} title={`${r.name} · 预计上线周期`} />],
  ]
  return (
    <Sheet
      title={
        <span className="flex flex-wrap items-center gap-2">
          {String(d.order).padStart(2, '0')} {d.name} <LabelBadge label={r.label} />
        </span>
      }
      onClose={onClose}
    >
      <p className="text-sm leading-relaxed text-slate-700">{d.description}</p>
      <div className="mt-2 text-xs text-slate-500">
        排名 #{r.rank} · {MODE_TEXT[r.mode]} · 来源：{d.source === 'skills' ? 'ecom-agent-skills 七阶段' : '本项目补充'}
      </div>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">计算过程（点数字展开）</h4>
      <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right tabular-nums text-slate-900">{v}</dd>
          </div>
        ))}
      </dl>
      {r.hitPains.length > 0 && (
        <p className="mt-2 text-xs text-amber-700">命中痛点：{r.hitPains.map((p) => label(PAINS, p)).join('、')}</p>
      )}

      <h4 className="mt-5 text-sm font-semibold text-slate-900">官方工具覆盖</h4>
      <p className="mt-1 text-xs text-slate-600">{d.officialCoverage.summary}</p>
      <ul className="mt-2 space-y-1 text-xs">
        {profile.platforms.map((pl) => {
          const c = d.officialCoverage.byPlatform[pl]
          return (
            <li key={pl} className="flex gap-2">
              <span className="w-24 shrink-0 text-slate-500">{label(PLATFORMS, pl)}</span>
              <span className="text-slate-800">{c ? `${COVERAGE_LABEL[c.level]}：${c.feature}` : '无'}</span>
            </li>
          )
        })}
      </ul>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">资损风险：{RISK_LABEL[d.lossRisk.level]}</h4>
      <p className="mt-1 text-xs text-slate-600">{d.lossRisk.source}</p>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">必须由人审批</h4>
      <ul className="mt-1 list-inside list-disc text-xs text-slate-700">
        {d.humanGate.map((g) => (
          <li key={g}>{g}</li>
        ))}
      </ul>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">数据依赖</h4>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {d.dataDeps.map((x) => (
          <span key={x.name} className={`rounded px-1.5 py-0.5 text-xs ${x.needsErp ? 'bg-amber-50 text-amber-800' : 'bg-slate-100 text-slate-700'}`}>
            {x.name}
            {x.needsErp && ' · 需 ERP'}
          </span>
        ))}
      </div>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">推荐交付形态</h4>
      <p className="mt-1 text-xs text-slate-700">{d.deliverable.form}</p>
      <p className="mt-1 text-xs text-slate-500">
        对应 skill：<code className="rounded bg-slate-100 px-1">{d.deliverable.skill}</code>
      </p>

      <h4 className="mt-5 text-sm font-semibold text-slate-900">人时公式说明</h4>
      <ul className="mt-1 space-y-1 text-xs text-slate-600">
        {d.weeklyHoursFormula.terms.map((t) => (
          <li key={t.v}>· 系数 {t.coef}：{t.why}</li>
        ))}
        <li>· {d.weeklyHoursFormula.note}</li>
        <li>· AI 替代比例：{d.aiRatioWhy}</li>
      </ul>
      <p className="mt-4 text-xs text-slate-400">以上系数均为{ASSUMPTION_NOTE}。</p>
    </Sheet>
  )
}
