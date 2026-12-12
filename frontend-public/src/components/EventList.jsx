import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { pick } from '../api.js'
import { dates } from '../format.js'
import { sectionPath, useLang } from '../routes.js'

// one event per row: poster left (or empty), text right
export default function EventList({ events }) {
  const { t } = useTranslation()
  const lang = useLang()
  return (
    <ul className="ev-list">
      {events.map((e, i) => (
        <li key={e.slug} className={e.status === 'PAST' ? 'is-past' : undefined}>
          <Link to={sectionPath(lang, 'events', e.slug)}>
            <span className="poster-thumb">
              {/* title is right next to it, so no alt */}
              {e.poster && (
                <img
                  src={e.poster.w400}
                  width={e.poster.width}
                  height={e.poster.height}
                  alt=""
                  loading={i < 2 ? undefined : 'lazy'}
                />
              )}
            </span>
            <span>
              {e.status === 'ONGOING' && <span className="label">{t('events.now')}</span>}
              <span className="ev-title">{pick(e, 'title', lang)[0]}</span>
              <span className="y">{dates(e.startDate, e.endDate, lang)}</span>
              {e.venueName && <span className="y">{e.venueName}</span>}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
