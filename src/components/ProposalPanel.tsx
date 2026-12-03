import { useMemo, useState } from 'react'
import { checkNumbers, collectAllowed } from '../engine/numberCheck'
import { buildFacts, templateProposal } from '../engine/proposalTemplate'
import type { DiagnosisResult, Profile } from '../engine/types'
import { Card } from './ui'

type Source = 'llm' | 'template'

const FAKE_SENTENCE = '上线后广告浪费预计减少 42.5%，一年多赚 137 万元。'

export function ProposalPanel({ result, profile }: { result: DiagnosisResult; profile: Profile }) {
  const facts = useMemo(() => buildFacts(result, profile), [result, profile])
  const allowed = useMemo(() => collectAllowed(result, profile), [result, profile])
  const [text, setText] = useState('')
  const [source, setSource] = useState<Source | null>(null)
  const [note, setNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [copied, setCopied] = useState(false)

  const check = useMemo(() => checkNumbers(text, allowed), [text, allowed])

  async function generate() {
    setLoading(true)
    setNote('')
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 25_000)
    try {
      const res = await fetch('/api/proposal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ facts }),
        signal: ctrl.signal,
      })
      const data = res.ok ? await res.json().catch(() => null) : null
      if (data && typeof data.text === 'string' && data.text.trim()) {
        setText(data.text.trim())
        setSource('llm')
      } else {
        setText(templateProposal(facts))
        setSource('template')
        setNote(data?.reason ?? (res.ok ? '接口未返回内容' : `接口不可用（HTTP ${res.status}）`))
      }
    } catch {
      setText(templateProposal(facts))
      setSource('template')
      setNote('接口超时或不可用')
    } finally {
      clearTimeout(timer)
      setLoading(false)
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      setNote('浏览器不允许写入剪贴板，请手动选中复制')
    }
  }

  const segments = useMemo(() => {
    const out: { s: string; tok?: (typeof check.tokens)[number] }[] = []
    let i = 0
    for (const t of check.tokens) {
      if (t.start > i) out.push({ s: text.slice(i, t.start) })
      out.push({ s: text.slice(t.start, t.end), tok: t })
      i = t.end
    }
    if (i < text.length) out.push({ s: text.slice(i) })
    return out
  }, [check, text])

  return (
    <Card
      title="一页方案"
      subtitle="LLM 只负责把上面算好的结果写成给老板看的文字，不算任何数；生成后逐个核对文中数字"
      className={text ? '' : 'print:hidden'}
      right={
        <div className="flex flex-wrap gap-2 print:hidden">
          <button
            type="button"
            onClick={generate}
            disabled={loading}
            className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {loading ? '生成中…' : text ? '重新生成' : '生成一页方案'}
          </button>
          <button
            type="button"
            onClick={copy}
            disabled={!text}
            className="rounded-md border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-40"
          >
            {copied ? '已复制' : '复制方案文字'}
          </button>
        </div>
      }
    >
      {!text ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-500 print:hidden">
          点“生成一页方案”。配置了 DEEPSEEK_API_KEY 时由 LLM 撰写；没配或调用失败，自动退回本地模板，演示照常进行。
        </p>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
            <span className={`rounded px-1.5 py-0.5 ${source === 'llm' ? 'bg-violet-50 text-violet-700' : 'bg-slate-100 text-slate-600'}`}>
              {source === 'llm' ? 'LLM 撰写' : '本地模板'}
            </span>
            {note && <span className="text-slate-400">{note}，已用本地模板</span>}
            <span
              className={`ml-auto rounded px-1.5 py-0.5 font-medium ${check.passed ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}
            >
              数字校验：共 {check.tokens.length} 个数字，
              {check.passed ? '全部能在诊断结果中找到出处' : `${check.unmatched.length} 个找不到出处`}
            </span>
          </div>

          <div className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 text-[15px] leading-7 text-slate-800 print:bg-white print:p-1 print:text-[10px] print:leading-snug">
            {segments.map((seg, i) =>
              seg.tok ? (
                <mark
                  key={i}
                  title={seg.tok.ok ? '已在诊断结果中找到' : '诊断结果里找不到这个数字'}
                  className={
                    seg.tok.ok
                      ? 'bg-transparent text-emerald-800 underline decoration-emerald-400 decoration-2 underline-offset-4 print:no-underline'
                      : 'rounded bg-rose-100 px-0.5 font-semibold text-rose-700 ring-1 ring-rose-400'
                  }
                >
                  {seg.s}
                </mark>
              ) : (
                <span key={i}>{seg.s}</span>
              ),
            )}
          </div>

          {!check.passed && (
            <p className="text-xs text-rose-700 print:hidden">
              标红的数字在结构化结果里找不到：{check.unmatched.map((t) => t.text).join('、')}。请删掉或改成页面上的数字后再发给客户。
            </p>
          )}

          <details className="print:hidden">
            <summary className="cursor-pointer text-xs text-slate-500">编辑方案文字（实时校验）</summary>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              rows={8}
              className="mt-2 w-full rounded-lg border border-slate-200 p-3 text-sm leading-6 focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setText((t) => `${t}\n${FAKE_SENTENCE}`)}
              className="mt-1 rounded-md border border-rose-200 px-2 py-1 text-xs text-rose-700 hover:bg-rose-50"
            >
              演示：插入一句 LLM 编造数字的话
            </button>
          </details>
        </div>
      )}
    </Card>
  )
}
