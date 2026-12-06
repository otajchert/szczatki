import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import usePageTitle from '../usePageTitle.js'

export default function WorkDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  usePageTitle(t('pages.work'))
  return (
    <>
      <h1>{t('pages.work')}</h1>
      <p>{slug}</p>
    </>
  )
}
