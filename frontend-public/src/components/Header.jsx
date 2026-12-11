import { useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { LANGS, sectionPath, switchLangPath, useLang } from '../routes.js'

function Links() {
  const { t } = useTranslation()
  const lang = useLang()
  return (
    <ul>
      <li>
        <NavLink to={sectionPath(lang, 'events')}>{t('nav.events')}</NavLink>
      </li>
      <li>
        <NavLink to={sectionPath(lang, 'gallery')}>{t('nav.gallery')}</NavLink>
      </li>
      <li>
        <NavLink to={sectionPath(lang, 'about')}>{t('nav.about')}</NavLink>
      </li>
    </ul>
  )
}

function Langs() {
  const { t } = useTranslation()
  const lang = useLang()
  const location = useLocation()
  return (
    <div className="langs" role="group" aria-label={t('nav.language')}>
      {LANGS.map((l, i) => (
        <span key={l}>
          {i > 0 && ' | '}
          {l === lang ? (
            <span className="lang active" aria-current="true">
              {l.toUpperCase()}
            </span>
          ) : (
            <Link className="lang" to={switchLangPath(location, l)} hrefLang={l} lang={l}>
              {l.toUpperCase()}
            </Link>
          )}
        </span>
      ))}
    </div>
  )
}

// light / dark for this visit, nothing stored (no cookies or storage on the site)
// kept on <html>, so switching PL/EN (new header) keeps it
function startsDark() {
  const chosen = document.documentElement.dataset.theme
  return chosen ? chosen === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
}

function ThemeButton({ dark, onClick }) {
  const { t } = useTranslation()
  return (
    <button
      type="button"
      className="theme"
      aria-pressed={dark}
      aria-label={t('nav.dark')}
      title={t('nav.dark')}
      onClick={onClick}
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

export default function Header() {
  const { t } = useTranslation()
  const lang = useLang()
  const { pathname } = useLocation()
  const [dark, setDark] = useState(startsDark)

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  const theme = <ThemeButton dark={dark} onClick={() => setDark(!dark)} />

  return (
    <header className="top">
      <div className="wrap bar">
        <Link to={`/${lang}`} className="logo">
          <img src={dark ? '/logo-white.png' : '/logo.png'} width="204" height="160" alt="Szczątki" />
        </Link>
        <nav className="nav" aria-label={t('nav.label')}>
          <Links />
          {theme}
          <Langs />
        </nav>
        {/* phone menu, key closes it again on every new page */}
        <details className="burger" key={pathname}>
          <summary aria-label={t('nav.menu')}>
            <span />
          </summary>
          <nav aria-label={t('nav.label')}>
            <Links />
            {theme}
            <Langs />
          </nav>
        </details>
      </div>
    </header>
  )
}
