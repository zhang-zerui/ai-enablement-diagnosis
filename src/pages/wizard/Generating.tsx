import { useEffect, useState } from 'react'

const STAGES = ['读取企业画像和痛点', '匹配 10 个业务环节', '计算业务损失、人力节省和可行性', '排 90 天路线图']

/** 过渡页：结果是同步算好的，这里只是让顾问和客户看清诊断在做什么 */
export function Generating({ onDone }: { onDone: () => void }) {
  const [i, setI] = useState(0)
  useEffect(() => {
    if (i >= STAGES.length) {
      const t = setTimeout(onDone, 200)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setI(i + 1), 280)
    return () => clearTimeout(t)
  }, [i, onDone])
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col justify-center px-4">
      <h1 className="text-xl font-semibold text-slate-900">正在生成诊断</h1>
      <ol className="mt-6 space-y-3">
        {STAGES.map((s, j) => (
          <li key={s} className={`flex items-center gap-3 text-sm transition ${j < i ? 'text-slate-900' : j === i ? 'text-slate-600' : 'text-slate-300'}`}>
            <span
              className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${
                j < i ? 'bg-indigo-600 text-white' : j === i ? 'animate-pulse bg-indigo-100 text-indigo-600' : 'bg-slate-100'
              }`}
            >
              {j < i ? '✓' : ''}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  )
}
