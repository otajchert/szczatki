import { useTranslation } from 'react-i18next'
import usePageTitle from '../usePageTitle.js'

export default function About() {
  const { t } = useTranslation()
  usePageTitle(t('nav.about'))
  return (
    <>
      <h1 className="page">{t('nav.about')}</h1>
      <p>bla bla bla</p>
    </>
  )
}
