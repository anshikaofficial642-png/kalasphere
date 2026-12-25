import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client'

export function useFetch(path, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [refreshIndex, setRefreshIndex] = useState(0)

  const reload = useCallback(() => setRefreshIndex((i) => i + 1), [])

  useEffect(() => {
    if (!path) { setLoading(false); return }
    let active = true
    setLoading(true)
    setError(null)
    api.get(path)
      .then((res) => { if (active) setData(res) })
      .catch((err) => { if (active) setError(err) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, refreshIndex, ...deps])

  return { data, loading, error, reload, setData }
}

export function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}
