import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import usePageTitle from '../usePageTitle.js'

export default function EventDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  usePageTitle(t('pages.event'))
  return (
    <>
      <h1 className="page">{t('pages.event')}</h1>
      <p>{slug}</p>
    </>
  )
}
