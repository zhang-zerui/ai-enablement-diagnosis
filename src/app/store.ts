// 诊断草稿：画像 + 系数存在 localStorage，刷新不丢
import { useEffect, useState } from 'react'
import { DEFAULT_ASSUMPTIONS, type Assumptions } from '../data/assumptions'
import { EMPTY_PROFILE } from '../data/presets'
import type { Profile } from '../engine/types'

const KEY = 'aed-draft-v2'

export interface Draft {
  profile: Profile
  assumptions: Assumptions
  /** 走完录入（或选了示例客户）才能看报告 */
  ready: boolean
  presetId: 'A' | 'B' | 'C' | null
}

const fresh = (): Draft => ({ profile: structuredClone(EMPTY_PROFILE), assumptions: DEFAULT_ASSUMPTIONS, ready: false, presetId: null })

function load(): Draft {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return fresh()
    const d = JSON.parse(raw) as Partial<Draft>
    // 合并默认值，兼容以后加字段
    return {
      profile: { ...structuredClone(EMPTY_PROFILE), ...d.profile, data: { ...EMPTY_PROFILE.data, ...d.profile?.data } },
      assumptions: { ...DEFAULT_ASSUMPTIONS, ...d.assumptions },
      ready: !!d.ready,
      presetId: d.presetId ?? null,
    }
  } catch {
    return fresh()
  }
}

export function useDraft() {
  const [draft, setDraft] = useState<Draft>(load)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(draft))
    } catch {
      /* 隐私模式下写不进去也不影响使用 */
    }
  }, [draft])
  return [draft, setDraft, fresh] as const
}
