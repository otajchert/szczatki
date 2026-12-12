import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'

// one-time message passed with navigate(path, { state }), not shown again after a reload
export default function useFlash(key) {
  const location = useLocation()
  const navigate = useNavigate()
  const [value, setValue] = useState(location.state?.[key] ?? null)

  useEffect(() => {
    if (location.state?.[key] != null) navigate(location.pathname, { replace: true })
  }, [location, navigate, key])

  return [value, setValue]
}
