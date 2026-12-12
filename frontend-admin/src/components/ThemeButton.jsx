import { useState } from 'react'
import { isDark, saveTheme } from '../theme.js'

export default function ThemeButton() {
  const [dark, setDark] = useState(isDark)

  function toggle() {
    saveTheme(dark ? 'light' : 'dark')
    setDark(!dark)
  }

  return (
    <button
      type="button"
      className="theme"
      aria-pressed={dark}
      aria-label="Tryb ciemny"
      title="Tryb ciemny"
      onClick={toggle}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {dark ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        ) : (
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        )}
      </svg>
    </button>
  )
}
