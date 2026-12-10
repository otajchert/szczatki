import { useEffect, useState } from 'react'
import { getJson } from './api.js'

// {data} or {error} for this path, {} while loading
export default function useApi(path) {
  const [result, setResult] = useState({})

  useEffect(() => {
    let live = true
    getJson(path).then(
      (data) => live && setResult({ path, data }),
      (err) => live && setResult({ path, error: err.message }),
    )
    return () => {
      live = false
    }
  }, [path])

  return result.path === path ? result : {}
}
