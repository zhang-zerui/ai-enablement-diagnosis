import { useState } from 'react'
import { BIZ_METRICS, metricDisplay, type BizMetricDef } from '../../data/businessMetrics'
import { PAIN_DOMAINS, PAINS } from '../../data/options'
import { PROCESSES } from '../../data/processes'
import type { Assumptions } from '../../data/assumptions'
import { metricValue } from '../../engine/score'
import type { Pain, Profile, ProcessId } from '../../engine/types'
import { Button, Card } from '../../components/ui'
import { inputCls } from '../../components/form'

const LEVELS: { v: 0 | 1 | 2; label: string }[] = [
  { v: 0, label: '没有' },
  { v: 1, label: '有' },
  { v: 2, label: '最痛' },
]

export function StepPains({ p, set, a }: { p: Profile; set: (p: Profile) => void; a: Assumptions }) {
  const [open, setOpen] = useState<string | null>(null)

  const setPain = (id: Pain, v: 0 | 1 | 2) => {
    const next = { ...p.pains }
    if (v === 0) delete next[id]
    else next[id] = v
    set({ ...p, pains: next })
  }
  const setMetric = (m: BizMetricDef, raw: string) => {
    const next = { ...p.metrics }
    if (raw.trim() === '') delete next[m.id]
    else {
      const n = Number(raw)
      if (!Number.isFinite(n) || n < 0) return
      next[m.id] = m.unit === '%' ? n / 100 : n
    }
    set({ ...p, metrics: next })
  }
  const shown = (m: BizMetricDef) => {
    const v = p.metrics[m.id]
    if (v === undefined) return ''
    return m.unit === '%' ? String(Math.round(v * 10000) / 100) : String(v)
  }

  const hitCount = Object.keys(p.pains).length + p.customPains.filter((c) => c.text.trim()).length

  return (
    <>
      <p className="-mt-2 text-sm text-slate-500">
        每个痛点选“没有 / 有 / 最痛”。痛点会放大对应环节的价值；没提的按行业基准的半档算。展开“关键指标”可以填客户的实际数，不填就用基准。
        <span className="ml-1 font-medium text-slate-700">已选 {hitCount} 项</span>
      </p>

      {PAIN_DOMAINS.map((d) => {
        const pains = PAINS.filter((x) => x.domain === d.id)
        const metrics = BIZ_METRICS.filter((m) => m.domain === d.id)
        const facts = metrics.filter((m) => m.kind === 'fact')
        const levers = metrics.filter((m) => m.kind === 'lever')
        const filled = metrics.filter((m) => p.metrics[m.id] !== undefined).length
        return (
          <Card key={d.id} title={d.label} subtitle={d.hint}>
            <ul className="divide-y divide-slate-100">
              {pains.map((x) => {
                const cur = p.pains[x.id] ?? 0
                return (
                  <li key={x.id} className="flex flex-col gap-2 py-3 first:pt-0 sm:flex-row sm:items-center sm:justify-between">
                    <span className={`text-sm ${cur ? 'font-medium text-slate-900' : 'text-slate-600'}`}>{x.label}</span>
                    <div className="inline-flex shrink-0 rounded-lg bg-slate-100 p-0.5" role="radiogroup" aria-label={x.label}>
                      {LEVELS.map((l) => (
                        <button
                          key={l.v}
                          type="button"
                          role="radio"
                          aria-checked={cur === l.v}
                          onClick={() => setPain(x.id, l.v)}
                          className={`rounded-md px-3 py-1 text-xs transition ${
                            cur === l.v
                              ? l.v === 2
                                ? 'bg-indigo-600 font-medium text-white shadow-sm'
                                : 'bg-white font-medium text-slate-900 shadow-sm'
                              : 'text-slate-500 hover:text-slate-700'
                          }`}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </li>
                )
              })}
            </ul>

            {metrics.length > 0 && (
              <div className="mt-3 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => setOpen(open === d.id ? null : d.id)}
                  className="text-sm text-indigo-600 hover:underline"
                >
                  {open === d.id ? '收起关键指标' : `关键指标（${metrics.length} 项${filled ? `，已填 ${filled}` : ''}）`}
                </button>
                {open === d.id && (
                  <div className="mt-3 space-y-4">
                    {[
                      { title: '客户实际数（不填用基准）', list: facts },
                      { title: '顾问假设：AI 能挽回 / 提升的比例', list: levers },
                    ]
                      .filter((g) => g.list.length)
                      .map((g) => (
                        <div key={g.title}>
                          <div className="mb-2 text-xs font-medium text-slate-500">{g.title}</div>
                          <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                            {g.list.map((m) => {
                              const eff = metricValue(m.id, p, a)
                              return (
                                <label key={m.id} className="block">
                                  <span className="block text-sm text-slate-700">{m.label}</span>
                                  <div className="mt-1 flex items-center gap-2">
                                    <input
                                      type="number"
                                      min={0}
                                      step={m.unit === '%' ? 0.1 : 0.5}
                                      value={shown(m)}
                                      placeholder={m.unit === '%' ? String(Math.round(eff.value * 10000) / 100) : String(eff.value)}
                                      onChange={(e) => setMetric(m, e.target.value)}
                                      className={`${inputCls} max-w-28`}
                                    />
                                    <span className="text-sm text-slate-500">{m.unit === '%' ? '%' : '个月'}</span>
                                  </div>
                                  <span className="mt-1 block text-xs leading-relaxed text-slate-400">
                                    {p.metrics[m.id] === undefined ? `当前按 ${metricDisplay(m, eff.value)}（${eff.source}）。` : '已用客户实际值。'}
                                    {m.why}
                                  </span>
                                </label>
                              )
                            })}
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </Card>
        )
      })}

      <CustomPains p={p} set={set} />
    </>
  )
}

function CustomPains({ p, set }: { p: Profile; set: (p: Profile) => void }) {
  const list = p.customPains
  const update = (i: number, patch: Partial<(typeof list)[number]>) =>
    set({ ...p, customPains: list.map((c, j) => (j === i ? { ...c, ...patch } : c)) })
  return (
    <Card title="客户自己说的痛点" subtitle="上面没有的，用客户原话记下来，选一个最相关的环节。按“有这个问题”计入，并原文写进方案">
      <div className="space-y-3">
        {list.map((c, i) => (
          <div key={i} className="flex flex-col gap-2 sm:flex-row">
            <input
              value={c.text}
              onChange={(e) => update(i, { text: e.target.value })}
              placeholder="例如：欧洲站 VAT 申报靠外包，经常被平台催资料"
              className={inputCls}
            />
            <div className="flex gap-2">
              <select
                value={c.processId}
                onChange={(e) => update(i, { processId: e.target.value as ProcessId })}
                className={`${inputCls} sm:w-44`}
                aria-label="关联环节"
              >
                {PROCESSES.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.name}
                  </option>
                ))}
              </select>
              <Button variant="ghost" onClick={() => set({ ...p, customPains: list.filter((_, j) => j !== i) })}>
                删除
              </Button>
            </div>
          </div>
        ))}
        <Button onClick={() => set({ ...p, customPains: [...list, { text: '', processId: 'selection' }] })}>+ 添加一条</Button>
      </div>
    </Card>
  )
}
