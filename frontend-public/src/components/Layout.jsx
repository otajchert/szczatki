import { useEffect, useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet, useLocation, useNavigationType } from 'react-router'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

export default function Layout({ lang }) {
  const { i18n } = useTranslation()
  const { pathname } = useLocation()
  const navType = useNavigationType()

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    if (i18n.language !== lang) i18n.changeLanguage(lang)
  }, [lang, i18n])

  // new page starts at the top, Back keeps the old place
  useEffect(() => {
    if (navType !== 'POP') window.scrollTo(0, 0)
  }, [pathname, navType])

  return (
    <>
      <Header />
      <main className="wrap">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
