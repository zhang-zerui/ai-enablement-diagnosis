import { PRESETS } from '../data/presets'
import { Button } from '../components/ui'

const INSIGHTS = [
  {
    title: '先看企业自己在哪儿亏钱',
    body: '亏损 SKU、广告空烧、断货压货、平台多扣费，这些业务损失通常比人力成本大一个量级。诊断先算“少亏多少”，再算“省多少人”。',
  },
  {
    title: '已经有的工具先用起来',
    body: '平台后台的 AI、ERP 自带的功能、自研系统，已经覆盖的环节建议直接用，不重复建设。不用主流 ERP、数据在表格里的企业也能诊断。',
  },
  {
    title: '从单点工具走到智能体',
    body: '大多数卖家已经在用 AI，但停在单点。90 天路线：速赢 → 按企业口径打通数据 → 动钱的环节 AI 出建议、人审批。',
  },
]

const STEPS = ['企业画像', '业务痛点', '系统与数据', '生成诊断报告']

export function Home({ onStart, onPreset, hasDraft, onResume }: { onStart: () => void; onPreset: (id: 'A' | 'B' | 'C') => void; hasDraft: boolean; onResume: () => void }) {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
      <section>
        <p className="text-sm font-medium text-indigo-600">跨境电商 · AI 赋能售前诊断</p>
        <h1 className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-4xl">
          这家企业该先在哪儿上 AI，
          <br className="hidden sm:block" />
          一年能少亏多少、省多少，90 天怎么落地
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600">
          顾问和客户一起填 3 页信息，几秒出诊断。所有金额由确定性规则计算、每个数字都能点开看公式；LLM 只负责把结果写成一页方案，写完再逐个核对数字。
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button variant="primary" onClick={onStart} className="px-5 py-2.5 text-base">
            新建诊断
          </Button>
          {hasDraft && (
            <Button onClick={onResume} className="px-5 py-2.5 text-base">
              继续上次的诊断
            </Button>
          )}
        </div>
        <ol className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm text-slate-500">
          {STEPS.map((s, i) => (
            <li key={s} className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                {i + 1}
              </span>
              {s}
              {i < STEPS.length - 1 && <span className="mx-1 text-slate-300">→</span>}
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-400">先看示例客户</h2>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPreset(p.id)}
              className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:border-indigo-300 hover:shadow-sm"
            >
              <span className="text-base font-semibold text-slate-900">{p.profile.name}</span>
              <span className="mt-2 text-sm leading-relaxed text-slate-500">{p.tagline}</span>
              <span className="mt-4 text-sm font-medium text-indigo-600 group-hover:underline">看诊断报告 →</span>
            </button>
          ))}
        </div>
      </section>

      <section className="mt-14 grid gap-8 md:grid-cols-3">
        {INSIGHTS.map((x, i) => (
          <div key={x.title}>
            <div className="text-sm font-semibold text-indigo-600">0{i + 1}</div>
            <h3 className="mt-2 text-base font-semibold text-slate-900">{x.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{x.body}</p>
          </div>
        ))}
      </section>

      <p className="mt-16 text-xs text-slate-400">所有基准数据均为示例假设，可按客户实际调整。示例客户为虚构画像，非真实企业。</p>
    </div>
  )
}
