// 数字格式化：界面、方案、数字校验共用同一套规则，保证“页面上看到的数字”和“校验用的数字”一致

/** 元 → “12.3 万” */
export const wan = (yuan: number) => `${round(yuan / 10_000, 1)} 万`
export const yuanFmt = (yuan: number) => `${Math.round(yuan).toLocaleString('zh-CN')} 元`
export const pct = (ratio: number) => `${round(ratio * 100, 0)}%`
export const num = (n: number, digits = 2) => `${round(n, digits)}`

export function round(n: number, digits = 2) {
  const f = 10 ** digits
  return Math.round((n + Number.EPSILON) * f) / f
}

export function formatMetric(value: number, unit: string) {
  switch (unit) {
    case '元/年':
    case '元':
      return wan(value)
    case '%':
      return pct(value)
    case '小时/周':
      return `${round(value, 1)} 小时/周`
    case '元/小时':
      return `${round(value, 1)} 元/小时`
    case '周':
      return `${round(value, 0)} 周`
    case '倍':
      return `×${round(value, 2)}`
    default:
      return `${round(value, 2)}`
  }
}
