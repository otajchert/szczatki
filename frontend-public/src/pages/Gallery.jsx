import { useEffect, useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigationType } from 'react-router'
import { getJson } from '../api.js'
import WorkTiles from '../components/WorkTiles.jsx'
import usePageTitle from '../usePageTitle.js'

// last gallery state for Back, memory only (gone after reload)
let saved = null

export default function Gallery() {
  const { t } = useTranslation()
  usePageTitle(t('nav.gallery'))
  const back = useNavigationType() === 'POP'
  const [restored] = useState(() => (back ? saved : null))
  const [list, setList] = useState(() => restored?.list || { items: [], page: 0, hasMore: false })
  const [status, setStatus] = useState(restored ? 'ok' : 'loading') // loading | ok | error

  function load(next) {
    getJson(`works?page=${next}`).then(
      (data) => {
        setList((old) => ({
          items: next === 0 ? data.items : [...old.items, ...data.items],
          page: next,
          hasMore: data.hasMore,
        }))
        setStatus('ok')
      },
      () => setStatus('error'),
    )
  }

  useEffect(() => {
    if (!restored) load(0)
  }, [restored])

  useLayoutEffect(() => {
    if (restored) window.scrollTo(0, restored.y)
  }, [restored])

  useEffect(() => {
    saved = { list, y: window.scrollY }
    const onScroll = () => {
      saved.y = window.scrollY
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [list])

  function loadMore() {
    setStatus('loading')
    load(list.page + 1)
  }

  return (
    <>
      <h1 className="page">{t('nav.gallery')}</h1>
      {list.items.length > 0 && <WorkTiles works={list.items} />}
      {status === 'ok' && list.items.length === 0 && <p>{t('gallery.empty')}</p>}
      {status === 'error' && <p role="alert">{t('error')}</p>}
      {list.hasMore && (
        <p className="more">
          <button type="button" onClick={loadMore} disabled={status === 'loading'}>
            {t('gallery.more')}
          </button>
        </p>
      )}
    </>
  )
}
