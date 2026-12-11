import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../routes.js'
import usePageTitle from '../usePageTitle.js'

export default function NotFound() {
  const { t } = useTranslation()
  const lang = useLang()
  usePageTitle(t('notFound.title'))
  return (
    <>
      <h1 className="page">{t('notFound.title')}</h1>
      <p>
        <Link to={`/${lang}`} className="underline">
          {t('notFound.home')}
        </Link>
      </p>
    </>
  )
}
