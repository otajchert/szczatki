import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import Banner from '../components/Banner.jsx'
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
      <h1 className="sr-only">Szczątki</h1>
      {/* nothing until the data is here, so nothing jumps when it arrives */}
      {!data && !error && <div className="loading" />}
      {data?.featuredEvents.length > 0 && <Banner events={data.featuredEvents} />}
      {(data || error) && (
        <section>
          <h2 className="section">{t('home.recent')}</h2>
          {error && <p role="alert">{t('error')}</p>}
          {data && data.recentWorks.length > 0 && <WorkTiles works={data.recentWorks} eager={4} />}
          {data && data.recentWorks.length === 0 && <p>{t('gallery.empty')}</p>}
          <p className="all">
            <Link to={sectionPath(lang, 'gallery')}>{t('home.all')}</Link>
          </p>
        </section>
      )}
    </>
  )
}
