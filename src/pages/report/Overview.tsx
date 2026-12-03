import { COVERAGE_SOURCE_LABEL, DATA_ACCESS, PAINS, label, storeWhere } from '../../data/options'
import { PROCESS_MAP } from '../../data/processes'
import type { Assumptions } from '../../data/assumptions'
import { dataReadiness } from '../../engine/score'
import { pct } from '../../engine/format'
import type { DiagnosisResult, Profile } from '../../engine/types'
import { Card, LabelTag, MODE_TEXT, Num, PageTitle, useUi } from '../../components/ui'

export function Overview({ result, profile, a }: { result: DiagnosisResult; profile: Profile; a: Assumptions }) {
  const { openProcess } = useUi()
  const t = result.totals
  const byId = Object.fromEntries(result.processes.map((r) => [r.id, r]))
  const covered = result.processes.filter((r) => r.label === 'covered').sort((x, y) => x.order - y.order)
  const deferred = result.processes.filter((r) => r.label === 'defer').sort((x, y) => x.rank - y.rank)
  const rd = dataReadiness(profile, a)
  // 客户说痛、但这次排不上的环节：要讲清为什么，不能悄悄放进暂缓
  const painfulDeferred = deferred.filter((r) => r.hitPains.some((x) => profile.pains[x] === 2))

  return (
    <>
      <PageTitle
        title="诊断结论"
        desc={`建议先在 ${t.agentCount} 个环节自建 Agent。${
          t.agentBusiness.value >= t.agentLabor.value
            ? '价值主要来自减少业务损失，其次是节省人力'
            : '这家规模下价值主要来自节省人力，业务损失减少是其次'
        }；增收潜力只做参考，不计入总额。`}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="年化总价值" m={t.agentTotal} title="自建 Agent 环节 · 年化总价值" strong note={`${t.agentCount} 个建议自建环节合计`} />
        <Stat label="业务损失减少" m={t.agentBusiness} title="自建 Agent 环节 · 业务损失减少" note="少亏的钱：亏损 SKU、断货、多扣费……" />
        <Stat label="人力节省" m={t.agentLabor} title="自建 Agent 环节 · 人力节省" note="按岗位人数封顶的保守口径" />
      </div>
      {t.agentUpside.value > 0 && (
        <p className="mt-3 text-sm text-slate-500">
          另有增收潜力 <Num m={t.agentUpside} title="自建 Agent 环节 · 增收潜力（不计入）" />
          ，属推测性，未计入总价值。
        </p>
      )}

      <h2 className="mb-3 mt-10 text-base font-semibold text-slate-900">首选 3 个环节</h2>
      <div className="grid gap-4 md:grid-cols-3">
        {result.top3.map((id, i) => {
          const r = byId[id]
          const d = PROCESS_MAP[id]
          const pains = r.hitPains.map((p) => label(PAINS, p))
          return (
            <button
              key={id}
              type="button"
              onClick={() => openProcess(id)}
              className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-indigo-300"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-indigo-600">首选 {i + 1}</span>
                <LabelTag label={r.label} />
              </div>
              <div className="mt-2 text-lg font-semibold text-slate-900">{r.name}</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">
                <Num m={r.totalValue} title={`${r.name} · 年化总价值`} />
                <span className="ml-1 text-sm font-normal text-slate-400">/年</span>
              </div>
              <ul className="mt-4 space-y-1.5 text-sm leading-relaxed text-slate-600">
                {d.bizValue?.kind === 'loss' && <li>· 主要价值：{d.bizValue.terms.map((x) => x.label).join('、')}</li>}
                {pains.length > 0 && <li>· 对应痛点：{pains.join('、')}</li>}
                <li>
                  · {MODE_TEXT[r.mode]}，约 {r.launchWeeks.value} 周上线
                </li>
                {r.coverage.value > 0 && <li>· {COVERAGE_SOURCE_LABEL[r.coverageSource]}只覆盖 {pct(r.coverage.value)}，增量要自建</li>}
              </ul>
            </button>
          )
        })}
      </div>

      <div className="mt-10 grid gap-4 md:grid-cols-2">
        <Card title="已有工具覆盖，先用起来" subtitle="不重复建设，这部分不卖给客户">
          {covered.length === 0 ? (
            <p className="text-sm text-slate-400">没有环节被现有工具充分覆盖</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {covered.map((r) => (
                <li key={r.id} className="flex justify-between gap-3">
                  <button type="button" onClick={() => openProcess(r.id)} className="text-slate-800 hover:text-indigo-700">
                    {r.name}
                  </button>
                  <span className="text-slate-500">{COVERAGE_SOURCE_LABEL[r.coverageSource]}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card title="数据底座" subtitle="决定能做多快">
          <div className="flex items-baseline gap-3">
            <span className="text-2xl font-semibold tabular-nums text-slate-900">{pct(rd.value)}</span>
            <span className="text-sm text-slate-500">数据就绪度</span>
          </div>
          <ul className="mt-3 space-y-1.5 text-sm text-slate-600">
            <li>
              ·{' '}
              {profile.data.orderStore === profile.data.inventoryStore
                ? `订单和库存都${storeWhere(profile.data.orderStore)}`
                : `订单${storeWhere(profile.data.orderStore)}，库存${storeWhere(profile.data.inventoryStore)}`}
              ，{label(DATA_ACCESS, profile.data.access)}
            </li>
            <li>· {profile.data.metricOwner ? '有人负责利润和费用口径' : '没人负责利润口径：第二阶段先开口径定义工作坊'}</li>
            {deferred.length > 0 && <li>· 暂缓：{deferred.map((r) => r.name).join('、')}，季度复评</li>}
          </ul>
          {painfulDeferred.length > 0 && (
            <div className="mt-4 rounded-lg bg-amber-50 p-3 text-sm leading-relaxed text-amber-900">
              {painfulDeferred.map((r) => (
                <p key={r.id}>
                  客户说痛的<b>{r.name}</b>暂时排不上：可行性只有 <Num m={r.feasibility} title={`${r.name} · 可行性`} />
                  ，{r.feasibility.value < a.agentMinFeasibility ? '数据还不就绪' : '价值排在后面'}。路线图第二阶段先补数据底座，补完重新诊断。
                </p>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  )
}

function Stat({ label: l, m, title, note, strong }: { label: string; m: DiagnosisResult['totals']['agentTotal']; title: string; note: string; strong?: boolean }) {
  return (
    <div className={`rounded-xl border p-5 ${strong ? 'border-indigo-200 bg-indigo-50/60' : 'border-slate-200 bg-white'}`}>
      <div className={`text-sm ${strong ? 'text-indigo-700' : 'text-slate-500'}`}>{l}</div>
      <div className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
        <Num m={m} title={title} />
      </div>
      <div className="mt-2 text-xs text-slate-400">{note}</div>
    </div>
  )
}
