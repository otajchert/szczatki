import { useEffect, useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigationType, useSearchParams } from 'react-router'
import { getJson, pick } from '../api.js'
import WorkTiles from '../components/WorkTiles.jsx'
import { useLang } from '../routes.js'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'

function option([value, label]) {
  return (
    <option key={value} value={value}>
      {label}
    </option>
  )
}

const KEYS = ['event', 'year', 'author']

let saved = null

function choices(f, lang) {
  return {
    event: f.events.map((e) => [e.slug, pick(e, 'title', lang)[0], e.status === 'PAST']),
    year: f.years.map((y) => [String(y), String(y)]),
    author: f.authors.map((a) => [a.id, a.name]),
  }
}

export default function Gallery() {
  const { t } = useTranslation()
  const lang = useLang()
  usePageTitle(t('nav.gallery'))
  const [params, setParams] = useSearchParams()
  const filters = useApi('filters')
  const back = useNavigationType() === 'POP'
  const [restored] = useState(() => (back ? saved : null))
  const [list, setList] = useState(() => restored?.list || { query: null, items: [], page: 0, hasMore: false })
  const [failed, setFailed] = useState(null)
  const [more, setMore] = useState(false)
  const [open, setOpen] = useState(false)

  const options = filters.data && choices(filters.data, lang)
  const active = {}
  for (const key of KEYS) {
    if (options?.[key].some(([value]) => value === params.get(key))) active[key] = params.get(key)
  }
  const plain = !KEYS.some((key) => params.get(key))
  const query = options ? new URLSearchParams(active).toString() : plain ? '' : null
  const loading = query !== null && query !== list.query && failed !== query
  const waiting = list.items.length === 0 && (query === null ? !filters.error : loading)

  useEffect(() => {
    if (query === null || query === list.query) return
    let live = true
    getJson(`works?${query ? query + '&' : ''}page=0`).then(
      (data) => {
        if (!live) return
        setList({ query, items: data.items, page: 0, hasMore: data.hasMore })
        setFailed(null)
      },
      () => live && setFailed(query),
    )
    return () => {
      live = false
    }
  }, [query, list.query])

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

  function choose(key, value) {
    const next = { ...active, [key]: value }
    setParams(
      KEYS.filter((k) => next[k]).map((k) => [k, next[k]]),
      { replace: true },
    )
  }

  function loadMore() {
    const q = list.query
    setMore(true)
    getJson(`works?${q ? q + '&' : ''}page=${list.page + 1}`)
      .then(
        (data) =>
          setList((old) =>
            old.query === q
              ? { ...old, items: [...old.items, ...data.items], page: old.page + 1, hasMore: data.hasMore }
              : old,
          ),
        () => setFailed(q),
      )
      .finally(() => setMore(false))
  }

  const count = Object.keys(active).length
  const filtered = count > 0

  return (
    <>
      <h1 className="page">{t('nav.gallery')}</h1>
      {options && filters.data.years.length > 0 && (
        <button
          type="button"
          className="filter-toggle"
          aria-expanded={open}
          aria-controls="filters"
          onClick={() => setOpen(!open)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 5h18l-7 8.5V19l-4 2v-7.5z" />
          </svg>
          {t('gallery.filters')}
          {filtered && ` (${count})`}
        </button>
      )}
      {options && filters.data.years.length > 0 && (
        <div className={open ? 'filters open' : 'filters'} id="filters">
          {KEYS.filter((key) => options[key].length > 0).map((key) => (
            <label key={key}>
              {t(`gallery.filter.${key}`)}
              <select value={active[key] || ''} onChange={(e) => choose(key, e.target.value)}>
                <option value="">{t(key === 'author' ? 'gallery.allAuthors' : 'gallery.all')}</option>
                {options[key].filter((o) => !o[2]).map(option)}
                {options[key].some((o) => o[2]) && (
                  <optgroup label={t('events.past')}>{options[key].filter((o) => o[2]).map(option)}</optgroup>
                )}
              </select>
            </label>
          ))}
          {filtered && (
            <button type="button" className="clear" onClick={() => setParams({}, { replace: true })}>
              {t('gallery.clear')}
            </button>
          )}
        </div>
      )}
      {waiting && <div className="loading" />}
      {list.items.length > 0 && <WorkTiles works={list.items} eager={4} />}
      {query === list.query && list.items.length === 0 && <p>{t(filtered ? 'gallery.noMatch' : 'gallery.empty')}</p>}
      {((query !== null && failed === query) || filters.error) && <p role="alert">{t('error')}</p>}
      {list.hasMore && query === list.query && (
        <p className="more">
          <button type="button" onClick={loadMore} disabled={more || loading}>
            {t('gallery.more')}
          </button>
        </p>
      )}
    </>
  )
}
