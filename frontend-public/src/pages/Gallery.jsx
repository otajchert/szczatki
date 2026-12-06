import { useTranslation } from 'react-i18next'
import usePageTitle from '../usePageTitle.js'

export default function Gallery() {
  const { t } = useTranslation()
  usePageTitle(t('nav.gallery'))
  return (
    <>
      <h1>{t('nav.gallery')}</h1>
      <p>zdjęcia</p>
    </>
  )
}
