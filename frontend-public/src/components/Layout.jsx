import { useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Outlet } from 'react-router'
import Footer from './Footer.jsx'
import Header from './Header.jsx'

export default function Layout({ lang }) {
  const { i18n } = useTranslation()

  useLayoutEffect(() => {
    document.documentElement.lang = lang
    if (i18n.language !== lang) i18n.changeLanguage(lang)
  }, [lang, i18n])

  return (
    <>
      <Header />
      <main className="main">
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
