import { CATEGORIES, FULFILLMENTS, GMV_BANDS, MODELS, ORDER_BANDS, PLATFORMS, REGIONS, ROLES } from '../../data/options'
import type { Profile } from '../../engine/types'
import { Card } from '../../components/ui'
import { Chip, Choice, Field, inputCls, numVal, toggle } from '../../components/form'

export function StepProfile({ p, set }: { p: Profile; set: (p: Profile) => void }) {
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => set({ ...p, [k]: v })
  const model = MODELS.find((m) => m.id === p.model)
  return (
    <>
      <Card title="基本信息">
        <div className="space-y-5">
          <Field label="客户名称" hint="只用于方案抬头">
            <input value={p.name} onChange={(e) => up('name', e.target.value)} className={inputCls} placeholder="例如：宁波某小家电工厂" />
          </Field>
          <Field label="在哪些平台卖" hint="可多选">
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((x) => (
                <Chip key={x.id} on={p.platforms.includes(x.id)} onClick={() => up('platforms', toggle(p.platforms, x.id))}>
                  {x.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="主要站点" hint="可多选">
            <div className="flex flex-wrap gap-2">
              {REGIONS.map((x) => (
                <Chip key={x.id} on={p.regions.includes(x.id)} onClick={() => up('regions', toggle(p.regions, x.id))}>
                  {x.label}
                </Chip>
              ))}
            </div>
          </Field>
          <Field label="主营类目">
            <Choice value={p.category} options={CATEGORIES} onChange={(v) => up('category', v)} />
          </Field>
        </div>
      </Card>

      <Card title="经营方式">
        <div className="space-y-5">
          <Field label="经营模式" hint={model?.hint}>
            <Choice value={p.model} options={MODELS} onChange={(v) => up('model', v)} />
          </Field>
          <Field label="履约方式">
            <Choice value={p.fulfillment} options={FULFILLMENTS} onChange={(v) => up('fulfillment', v)} />
          </Field>
        </div>
      </Card>

      <Card title="规模">
        <div className="space-y-5">
          <Field label="年 GMV" hint="业务损失按区间中值计算">
            <Choice value={p.gmvBand} options={GMV_BANDS} onChange={(v) => up('gmvBand', v)} />
          </Field>
          <Field label="月订单量">
            <Choice value={p.ordersBand} options={ORDER_BANDS} onChange={(v) => up('ordersBand', v)} />
          </Field>
          <Field label="在售 SKU 数">
            <input type="number" min={0} value={p.skuCount} onChange={(e) => up('skuCount', numVal(e.target.value))} className={`${inputCls} max-w-40`} />
          </Field>
        </div>
      </Card>

      <Card title="团队" subtitle="没有专职的岗位填 0，按运营兼着做计算；月薪为人均，默认值是示例假设">
        <div className="grid grid-cols-[1fr_5rem_7rem] items-center gap-x-3 gap-y-2 text-sm">
          <span className="text-xs text-slate-400">岗位</span>
          <span className="text-xs text-slate-400">人数</span>
          <span className="text-xs text-slate-400">人均月薪（元）</span>
          {ROLES.map((r) => (
            <div key={r.id} className="contents">
              <span className="text-slate-700">{r.label}</span>
              <input
                type="number"
                min={0}
                value={p.team[r.id]}
                onChange={(e) => up('team', { ...p.team, [r.id]: numVal(e.target.value) })}
                className={inputCls}
                aria-label={`${r.label}人数`}
              />
              <input
                type="number"
                min={0}
                step={500}
                value={p.salary[r.id]}
                onChange={(e) => up('salary', { ...p.salary, [r.id]: numVal(e.target.value) })}
                className={inputCls}
                aria-label={`${r.label}月薪`}
              />
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
