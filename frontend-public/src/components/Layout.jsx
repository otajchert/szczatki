import { useEffect, useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

export default function Layout({ lang }) {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const navType = useNavigationType()
  const home = pathname.replace(/\/$/, '') === `/${lang}`

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    if (i18n.language !== lang) i18n.changeLanguage(lang)
  }, [lang, i18n])

  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navType])

  return (
    <>
      <a
        className="skip"
        href="#main"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('main').focus()
        }}
      >
        {t('skip')}
      </a>
      <Header />
      <main className={home ? 'wrap' : 'wrap wall'} id="main" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
