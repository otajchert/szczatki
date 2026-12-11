import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { pick } from '../api.js'
import Markdown from '../components/Markdown.jsx'
import WorkTiles from '../components/WorkTiles.jsx'
import { dates, line } from '../format.js'
import { useLang } from '../routes.js'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'
import NotFound from './NotFound.jsx'

export default function EventDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const { data, error } = useApi(`events/${encodeURIComponent(slug)}`)

  if (error === 'NOT_FOUND') return <NotFound />
  if (error) return <p role="alert">{t('error')}</p>
  if (!data) return null
  return <Event event={data} />
}

function Event({ event }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [title] = pick(event, 'title', lang)
  const [description, descriptionLang] = pick(event, 'description', lang)
  const poster = event.poster
  usePageTitle(title)

  return (
    <article className="event">
      {/* poster left, details right on wide screens */}
      <div className={poster ? 'event-top' : undefined}>
        {poster && (
          <a href={poster.w2000} className="main-image">
            <img
              src={poster.w1200}
              width={poster.width}
              height={poster.height}
              alt={pick(poster, 'alt', lang)[0] || title}
            />
          </a>
        )}
        <div className="info">
          <div className="meta">
            {event.status === 'ONGOING' && <p className="label">{t('events.now')}</p>}
            <h1>{title}</h1>
            <p>{line(dates(event.startDate, event.endDate, lang), event.timeInfo)}</p>
            {(event.venueName || event.venueAddress) && <p>{line(event.venueName, event.venueAddress)}</p>}
            {event.externalUrl && (
              <p className="more-link">
                <a href={event.externalUrl} target="_blank" rel="noopener">
                  {t('events.more')}
                </a>
              </p>
            )}
          </div>
          <div className="text">
            {description && descriptionLang !== lang && <p className="notice">{t('notTranslated')}</p>}
            {description && (
              <div lang={descriptionLang}>
                <Markdown text={description} />
              </div>
            )}
          </div>
        </div>
      </div>
      {event.works.length > 0 && (
        <section className="event-works">
          <h2 className="section">{t('events.works')}</h2>
          <WorkTiles works={event.works} />
        </section>
      )}
    </article>
  )
}
