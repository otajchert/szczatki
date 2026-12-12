import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { pick, srcSet } from '../api.js'
import WorkTiles from '../components/WorkTiles.jsx'
import { dates, line } from '../format.js'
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
      {data?.featuredEvent && <Featured event={data.featuredEvent} />}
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

function Featured({ event }) {
  const { t } = useTranslation()
  const lang = useLang()
  const to = sectionPath(lang, 'events', event.slug)
  const [title] = pick(event, 'title', lang)
  return (
    <section className="featured">
      {event.poster && (
        <Link to={to} className="poster" tabIndex={-1}>
          <img
            src={event.poster.w1200}
            srcSet={srcSet(event.poster)}
            sizes="(max-width: 760px) 100vw, 24rem"
            width={event.poster.width}
            height={event.poster.height}
            alt={pick(event.poster, 'alt', lang)[0] || title}
          />
        </Link>
      )}
      <div>
        {event.status === 'ONGOING' && <p className="label">{t('events.now')}</p>}
        <h2>
          <Link to={to}>{title}</Link>
        </h2>
        <p>{line(dates(event.startDate, event.endDate, lang), event.venueName)}</p>
      </div>
    </section>
  )
}
