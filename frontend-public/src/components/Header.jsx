import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation } from 'react-router'
import { LANGS, sectionPath, switchLangPath, useLang } from '../routes.js'

export default function Header() {
  const { t } = useTranslation()
  const lang = useLang()
  const location = useLocation()

  return (
    <header className="topbar">
      {/* TODO real logo (svg) when ready */}
      <Link to={`/${lang}`} className="logo">
        Szczątki
      </Link>
      <nav className="menu" aria-label={t('nav.label')}>
        <NavLink to={sectionPath(lang, 'events')}>{t('nav.events')}</NavLink>
        <NavLink to={sectionPath(lang, 'gallery')}>{t('nav.gallery')}</NavLink>
        <NavLink to={sectionPath(lang, 'about')}>{t('nav.about')}</NavLink>
      </nav>
      <div className="langs" role="group" aria-label={t('nav.language')}>
        {LANGS.map((l, i) => (
          <span key={l}>
            {i > 0 && <span className="sep">|</span>}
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
    </header>
  )
}
