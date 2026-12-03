import { DATA_ACCESS, DATA_STORES, FINANCE_SYSTEMS, OFFICIAL_TOOLS, SAAS_TOOLS } from '../../data/options'
import { PROCESSES } from '../../data/processes'
import type { Profile } from '../../engine/types'
import { Card } from '../../components/ui'
import { Chip, Choice, Field, inputCls, toggle } from '../../components/form'

const YES_NO = [
  { id: 'yes', label: '有' },
  { id: 'no', label: '没有' },
] as const

export function StepSystems({ p, set }: { p: Profile; set: (p: Profile) => void }) {
  const data = (patch: Partial<Profile['data']>) => set({ ...p, data: { ...p.data, ...patch } })
  const tools = OFFICIAL_TOOLS.filter((t) => p.platforms.includes(t.platform))
  return (
    <>
      <Card title="数据底座" subtitle="不看用的是哪家 ERP，看数据在哪、能不能取出来。这决定 AI 能不能落地、要多久">
        <div className="space-y-5">
          <Field label="订单数据在哪">
            <Choice value={p.data.orderStore} options={DATA_STORES} onChange={(v) => data({ orderStore: v })} />
          </Field>
          <Field label="库存数据在哪">
            <Choice value={p.data.inventoryStore} options={DATA_STORES} onChange={(v) => data({ inventoryStore: v })} />
          </Field>
          <Field label="数据能不能取出来">
            <Choice value={p.data.access} options={DATA_ACCESS} onChange={(v) => data({ access: v })} />
          </Field>
          <Field label="有没有人负责指标口径" hint="利润、费用分摊怎么算，谁说了算">
            <Choice value={p.data.metricOwner ? 'yes' : 'no'} options={[...YES_NO]} onChange={(v) => data({ metricOwner: v === 'yes' })} />
          </Field>
          <Field label="财务系统">
            <Choice value={p.data.finance} options={FINANCE_SYSTEMS} onChange={(v) => data({ finance: v })} />
          </Field>
          <Field label="有没有 BI 看板">
            <Choice value={p.hasBI ? 'yes' : 'no'} options={[...YES_NO]} onChange={(v) => set({ ...p, hasBI: v === 'yes' })} />
          </Field>
          <Field label="在用的系统（可选）" hint="只记录，不参与计算">
            <input value={p.systemNote ?? ''} onChange={(e) => set({ ...p, systemNote: e.target.value })} className={inputCls} placeholder="例如：SaaS ERP + 自研中台" />
          </Field>
        </div>
      </Card>

      <Card title="已经在用的工具" subtitle="已经覆盖的环节会标成“用现有工具”，不重复建设">
        <div className="space-y-5">
          <Field label="平台官方 AI 功能" hint={tools.length ? '只列出所选平台的' : '先在第 1 步选平台'}>
            <div className="flex flex-wrap gap-2">
              {tools.map((t) => (
                <Chip key={t.id} on={p.officialTools.includes(t.id)} onClick={() => set({ ...p, officialTools: toggle(p.officialTools, t.id) })}>
                  {t.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="ERP / SaaS 自带功能">
            <div className="flex flex-wrap gap-2">
              {SAAS_TOOLS.map((t) => (
                <Chip key={t.id} on={p.saasTools.includes(t.id)} onClick={() => set({ ...p, saasTools: toggle(p.saasTools, t.id) })}>
                  {t.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="自研系统已经覆盖的环节">
            <div className="flex flex-wrap gap-2">
              {PROCESSES.map((x) => (
                <Chip key={x.id} on={p.selfBuilt.includes(x.id)} onClick={() => set({ ...p, selfBuilt: toggle(p.selfBuilt, x.id) })}>
                  {x.name}
                </Chip>
              ))}
            </div>
          </Field>
        </div>
      </Card>
    </>
  )
}
