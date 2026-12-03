import { ASSUMPTION_META, DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions'
import { Card } from './ui'

export function AssumptionsPanel({ value, onChange }: { value: Assumptions; onChange: (a: Assumptions) => void }) {
  const groups = [...new Set(ASSUMPTION_META.map((m) => m.group))]
  const changed = ASSUMPTION_META.filter((m) => value[m.key] !== DEFAULT_ASSUMPTIONS[m.key]).length
  return (
    <Card
      title="假设面板"
      subtitle="所有基准系数均为示例假设，可按客户实际调整；改动后全页实时重算，刷新页面恢复默认"
      className="print:hidden"
      right={
        <button
          type="button"
          disabled={changed === 0}
          onClick={() => onChange(DEFAULT_ASSUMPTIONS)}
          className="rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          恢复默认{changed > 0 ? `（已改 ${changed} 项）` : ''}
        </button>
      }
    >
      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g) => (
          <fieldset key={g} className="rounded-lg border border-slate-200 p-3">
            <legend className="px-1 text-xs font-semibold text-slate-700">{g}</legend>
            <div className="space-y-2">
              {ASSUMPTION_META.filter((m) => m.group === g).map((m) => {
                const dirty = value[m.key] !== DEFAULT_ASSUMPTIONS[m.key]
                return (
                  <label key={m.key} className="grid grid-cols-[1fr_5.5rem] items-center gap-2">
                    <span className="min-w-0">
                      <span className={`block text-xs ${dirty ? 'font-semibold text-indigo-700' : 'text-slate-700'}`}>{m.label}</span>
                      <span className="block truncate text-[11px] text-slate-400" title={m.why}>
                        {m.why}
                      </span>
                    </span>
                    <input
                      type="number"
                      step={m.step}
                      min={m.min}
                      max={m.max}
                      value={value[m.key]}
                      onChange={(e) => {
                        const n = Number(e.target.value)
                        if (!Number.isFinite(n)) return
                        onChange({ ...value, [m.key]: Math.min(m.max, Math.max(m.min, n)) })
                      }}
                      className={`w-full rounded-md border px-2 py-1 text-right text-sm tabular-nums focus:border-indigo-500 focus:outline-none ${
                        dirty ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'
                      }`}
                    />
                  </label>
                )
              })}
            </div>
          </fieldset>
        ))}
      </div>
    </Card>
  )
}
