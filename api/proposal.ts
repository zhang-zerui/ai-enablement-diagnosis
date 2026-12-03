// Vercel Serverless Function：/api/proposal
// 只做一件事：根据前端传来的、已经算好的结构化结果，让 LLM 写一段给老板看的方案摘要。
// key 只放在 Vercel 环境变量 DEEPSEEK_API_KEY 里，前端拿不到。没配 key 或调用失败时返回 fallback，前端退回本地模板。

interface Req {
  method?: string
  body?: unknown
}
interface Res {
  status: (code: number) => Res
  json: (data: unknown) => void
  setHeader: (k: string, v: string) => void
}

const SYSTEM = `你是跨境电商 AI 赋能顾问，给客户老板写“一页方案”摘要。
硬性要求：
1. 300 字以内，中文，口吻专业、直接，面向老板。
2. 只能使用输入 JSON 里出现的数字，原样引用（包括“万”等单位），不得自行计算、换算、四舍五入或编造任何新数字，包括百分比、倍数、天数。
3. 结构：一句话结论（年化总价值，拆成业务损失减少和人力节省；增收潜力只能说“未计入”）→ 首选环节及各自年化价值和实施方式 → 哪些环节已有工具覆盖、先用起来 → 客户自述的痛点（customPains）怎么解决 → 数据现状与 90 天节奏 → 一句风控承诺（动钱的动作人审批、全程留痕）。
4. 不要出现任何真实公司或品牌名，平台名除外。
5. 只输出正文，不要标题、不要 Markdown。`

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ fallback: true, reason: '仅支持 POST' })

  const key = process.env.DEEPSEEK_API_KEY
  if (!key) return res.status(200).json({ fallback: true, reason: '未配置 DEEPSEEK_API_KEY' })

  let facts: unknown
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body
    facts = (body as { facts?: unknown })?.facts
  } catch {
    facts = undefined
  }
  if (!facts || typeof facts !== 'object') return res.status(400).json({ fallback: true, reason: '请求缺少 facts' })
  const payload = JSON.stringify(facts)
  if (payload.length > 8000) return res.status(413).json({ fallback: true, reason: '输入过长' })

  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 20_000)
  try {
    const r = await fetch(`${process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com'}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL ?? 'deepseek-chat',
        temperature: 0.3,
        max_tokens: 600,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: `诊断结果（结构化 JSON）：\n${payload}` },
        ],
      }),
      signal: ctrl.signal,
    })
    if (!r.ok) return res.status(200).json({ fallback: true, reason: `LLM 接口返回 ${r.status}` })
    const data = (await r.json()) as { choices?: { message?: { content?: string } }[] }
    const text = data.choices?.[0]?.message?.content?.trim()
    if (!text) return res.status(200).json({ fallback: true, reason: 'LLM 未返回内容' })
    return res.status(200).json({ text })
  } catch {
    return res.status(200).json({ fallback: true, reason: 'LLM 调用超时或失败' })
  } finally {
    clearTimeout(timer)
  }
}
