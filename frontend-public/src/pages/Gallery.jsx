import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getJson } from '../api.js'
import WorkTiles from '../components/WorkTiles.jsx'
import usePageTitle from '../usePageTitle.js'

export default function Gallery() {
  const { t } = useTranslation()
  usePageTitle(t('nav.gallery'))
  const [items, setItems] = useState([])
  const [page, setPage] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [status, setStatus] = useState('loading') // loading | ok | error

  // TODO keep loaded pages when coming back from a work
  function load(next) {
    getJson(`works?page=${next}`).then(
      (data) => {
        setItems((old) => (next === 0 ? data.items : [...old, ...data.items]))
        setPage(next)
        setHasMore(data.hasMore)
        setStatus('ok')
      },
      () => setStatus('error'),
    )
  }

  useEffect(() => {
    load(0)
  }, [])

  function loadMore() {
    setStatus('loading')
    load(page + 1)
  }

  return (
    <>
      <h1>{t('nav.gallery')}</h1>
      {items.length > 0 && <WorkTiles works={items} />}
      {status === 'ok' && items.length === 0 && <p>{t('gallery.empty')}</p>}
      {status === 'error' && <p role="alert">{t('error')}</p>}
      {hasMore && (
        <button type="button" className="more" onClick={loadMore} disabled={status === 'loading'}>
          {t('gallery.more')}
        </button>
      )}
    </>
  )
}
