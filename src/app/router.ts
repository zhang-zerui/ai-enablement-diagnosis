// 极简 hash 路由：不引依赖，Vercel 静态托管刷新也不会 404
import { useCallback, useEffect, useState } from 'react'

const read = () => window.location.hash.replace(/^#/, '') || '/'

export function navigate(to: string) {
  if (read() !== to) window.location.hash = to
  window.scrollTo({ top: 0 })
}

export function useHashRoute() {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => setPath(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = useCallback((to: string) => navigate(to), [])
  return [path, go] as const
}
