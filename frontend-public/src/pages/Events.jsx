import { useTranslation } from 'react-i18next'
import EventList from '../components/EventList.jsx'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'

export default function Events() {
  const { t } = useTranslation()
  const { data, error } = useApi('events')
  usePageTitle(t('nav.events'))

  return (
    <>
      <h1 className="page">{t('nav.events')}</h1>
      {error && <p role="alert">{t('error')}</p>}
      {data && (
        <>
          <section className="ev-section">
            <h2 className="section">{t('events.current')}</h2>
            {data.current.length > 0 ? <EventList events={data.current} /> : <p>{t('events.noCurrent')}</p>}
          </section>
          <section className="ev-section">
            <h2 className="section">{t('events.past')}</h2>
            {data.past.length > 0 ? <EventList events={data.past} /> : <p>{t('events.noPast')}</p>}
          </section>
        </>
      )}
    </>
  )
}
