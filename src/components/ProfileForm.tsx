import type { ReactNode } from 'react'
import {
  CATEGORIES,
  ERPS,
  FULFILLMENTS,
  GMV_BANDS,
  MODELS,
  OFFICIAL_TOOLS,
  ORDER_BANDS,
  PAINS,
  PLATFORMS,
  REGIONS,
  ROLES,
} from '../data/options'
import { PRESETS } from '../data/presets'
import type { Pain, Profile } from '../engine/types'

interface Props {
  profile: Profile
  onChange: (p: Profile) => void
  activePreset: string | null
  onPreset: (id: 'A' | 'B' | 'C') => void
}

const toggle = <T,>(arr: T[], x: T) => (arr.includes(x) ? arr.filter((y) => y !== x) : [...arr, x])

function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{label}</span>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      {children}
    </div>
  )
}

function Chip({ on, onClick, children, disabled }: { on: boolean; onClick: () => void; children: ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-md border px-2 py-1 text-xs transition ${
        on ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
      } disabled:cursor-not-allowed disabled:opacity-40`}
    >
      {children}
    </button>
  )
}

const selectCls = 'w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none'
const inputCls = 'w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-sm text-slate-800 tabular-nums focus:border-indigo-500 focus:outline-none'

const numVal = (s: string) => {
  const n = Number(s)
  return Number.isFinite(n) && n >= 0 ? n : 0
}

export function ProfileForm({ profile: p, onChange, activePreset, onPreset }: Props) {
  const set = <K extends keyof Profile>(k: K, v: Profile[K]) => onChange({ ...p, [k]: v })

  const cyclePain = (id: Pain) => {
    const cur = p.pains[id] ?? 0
    const next = { ...p.pains }
    if (cur === 0) next[id] = 1
    else if (cur === 1) next[id] = 2
    else delete next[id]
    set('pains', next)
  }

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="text-xs font-medium text-slate-700">示例客户 · 一键填充</div>
        <div className="grid gap-2">
          {PRESETS.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => onPreset(x.id)}
              className={`rounded-lg border px-3 py-2 text-left transition ${
                activePreset === x.id ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 bg-white hover:border-slate-400'
              }`}
            >
              <div className="text-sm font-medium text-slate-900">{x.title}</div>
              <div className="text-[11px] leading-snug text-slate-500">{x.tagline}</div>
            </button>
          ))}
        </div>
      </div>

      <Field label="客户名称">
        <input className={inputCls} value={p.name} onChange={(e) => set('name', e.target.value)} />
      </Field>

      <Field label="平台" hint="多选">
        <div className="flex flex-wrap gap-1.5">
          {PLATFORMS.map((x) => (
            <Chip key={x.id} on={p.platforms.includes(x.id)} onClick={() => set('platforms', toggle(p.platforms, x.id))}>
              {x.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="主要站点" hint="多选">
        <div className="flex flex-wrap gap-1.5">
          {REGIONS.map((x) => (
            <Chip key={x.id} on={p.regions.includes(x.id)} onClick={() => set('regions', toggle(p.regions, x.id))}>
              {x.label}
            </Chip>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="类目">
          <select className={selectCls} value={p.category} onChange={(e) => set('category', e.target.value as Profile['category'])}>
            {CATEGORIES.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </Field>
        <Field label="经营模式">
          <select className={selectCls} value={p.model} onChange={(e) => set('model', e.target.value as Profile['model'])}>
            {MODELS.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="履约方式">
        <select className={selectCls} value={p.fulfillment} onChange={(e) => set('fulfillment', e.target.value as Profile['fulfillment'])}>
          {FULFILLMENTS.map((x) => (
            <option key={x.id} value={x.id}>{x.label}</option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="年 GMV">
          <select className={selectCls} value={p.gmvBand} onChange={(e) => set('gmvBand', e.target.value)}>
            {GMV_BANDS.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </Field>
        <Field label="月订单量">
          <select className={selectCls} value={p.ordersBand} onChange={(e) => set('ordersBand', e.target.value)}>
            {ORDER_BANDS.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </Field>
      </div>

      <Field label="在售 SKU 数">
        <input type="number" min={0} className={inputCls} value={p.skuCount} onChange={(e) => set('skuCount', numVal(e.target.value))} />
      </Field>

      <Field label="团队配置" hint="人数 · 人均月薪（元）">
        <div className="space-y-1.5">
          {ROLES.map((r) => (
            <div key={r.id} className="grid grid-cols-[5.5rem_1fr_1.4fr] items-center gap-2">
              <span className="text-xs text-slate-600">{r.label}</span>
              <input
                type="number"
                min={0}
                aria-label={`${r.label}人数`}
                className={inputCls}
                value={p.team[r.id]}
                onChange={(e) => set('team', { ...p.team, [r.id]: numVal(e.target.value) })}
              />
              <input
                type="number"
                min={0}
                step={500}
                aria-label={`${r.label}月薪`}
                className={inputCls}
                value={p.salary[r.id]}
                onChange={(e) => set('salary', { ...p.salary, [r.id]: numVal(e.target.value) })}
              />
            </div>
          ))}
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="ERP">
          <select className={selectCls} value={p.erp} onChange={(e) => set('erp', e.target.value as Profile['erp'])}>
            {ERPS.map((x) => (
              <option key={x.id} value={x.id}>{x.label}</option>
            ))}
          </select>
        </Field>
        <Field label="BI">
          <label className="flex h-[34px] items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={p.hasBI} onChange={(e) => set('hasBI', e.target.checked)} className="accent-indigo-600" />
            已有 BI
          </label>
        </Field>
      </div>

      <Field label="已在用的官方 AI 工具" hint="多选">
        <div className="flex flex-wrap gap-1.5">
          {OFFICIAL_TOOLS.map((x) => (
            <Chip
              key={x.id}
              on={p.officialTools.includes(x.id)}
              disabled={!p.platforms.includes(x.platform)}
              onClick={() => set('officialTools', toggle(p.officialTools, x.id))}
            >
              {x.label}
            </Chip>
          ))}
        </div>
      </Field>

      <Field label="痛点" hint="点一次 = 有，点两次 = 最痛">
        <div className="flex flex-wrap gap-1.5">
          {PAINS.map((x) => {
            const w = p.pains[x.id] ?? 0
            return (
              <button
                key={x.id}
                type="button"
                onClick={() => cyclePain(x.id)}
                className={`rounded-md border px-2 py-1 text-xs transition ${
                  w === 2
                    ? 'border-rose-600 bg-rose-600 text-white'
                    : w === 1
                      ? 'border-amber-500 bg-amber-50 text-amber-800'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {x.label}
                {w === 2 && ' · 最痛'}
              </button>
            )
          })}
        </div>
      </Field>
    </div>
  )
}
