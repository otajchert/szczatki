import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import WorkTiles from '../components/WorkTiles.jsx'
import { sectionPath, useLang } from '../routes.js'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'

export default function Home() {
  const { t } = useTranslation()
  const lang = useLang()
  const { data, error } = useApi('home')
  usePageTitle(null)

  return (
    <>
      <h1>Szczątki</h1>
      {/* TODO featured event poster */}
      <h2>{t('home.recent')}</h2>
      {error && <p role="alert">{t('error')}</p>}
      {data && data.recentWorks.length > 0 && <WorkTiles works={data.recentWorks} />}
      {data && data.recentWorks.length === 0 && <p>{t('gallery.empty')}</p>}
      <p>
        <Link to={sectionPath(lang, 'gallery')}>{t('home.all')}</Link>
      </p>
    </>
  )
}
