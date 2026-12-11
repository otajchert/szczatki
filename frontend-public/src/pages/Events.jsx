import { useTranslation } from 'react-i18next'
import usePageTitle from '../usePageTitle.js'

export default function Events() {
  const { t } = useTranslation()
  usePageTitle(t('nav.events'))
  return (
    <>
      <h1 className="page">{t('nav.events')}</h1>
      <p>lista wydarzeń</p>
    </>
  )
}
