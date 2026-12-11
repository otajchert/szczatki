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

export default function Header() {
  const { t } = useTranslation()
  const lang = useLang()
  const { pathname } = useLocation()

  return (
    <header className="top">
      <div className="wrap bar">
        {/* TODO real logo (svg) when ready */}
        <Link to={`/${lang}`} className="logo">
          Szczątki
        </Link>
        <nav className="nav" aria-label={t('nav.label')}>
          <Links />
          <Langs />
        </nav>
        {/* phone menu, key closes it again on every new page */}
        <details className="burger" key={pathname}>
          <summary aria-label={t('nav.menu')}>
            <span />
          </summary>
          <nav aria-label={t('nav.label')}>
            <Links />
            <Langs />
          </nav>
        </details>
      </div>
    </header>
  )
}
