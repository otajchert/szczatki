import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { pick, srcSet } from '../api.js'
import { dates, line } from '../format.js'
import { sectionPath, useLang } from '../routes.js'

const EVERY = 6000

// home page events: one poster at a time, a click opens the event
// moves on by itself until someone takes over (arrows, dots, swipe) or pauses it
export default function Banner({ events }) {
  const { t } = useTranslation()
  const lang = useLang()
  const count = events.length
  const many = count > 1
  const [shown, setShown] = useState(0)
  // nothing moves by itself for people who asked for less motion
  const [auto, setAuto] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches)
  // mouse over it or keyboard in it: wait
  const [hold, setHold] = useState(false)
  const startX = useRef(null)
  const swiped = useRef(false)

  useEffect(() => {
    if (!many || !auto || hold) return
    const timer = setInterval(() => setShown((i) => (i + 1) % count), EVERY)
    return () => clearInterval(timer)
  }, [many, auto, hold, count])

  // a step by hand stops the moving for good
  function go(i) {
    setAuto(false)
    setShown((i + count) % count)
  }

  function down(e) {
    startX.current = e.clientX
    swiped.current = false
  }

  function up(e) {
    if (startX.current === null) return
    const dx = e.clientX - startX.current
    startX.current = null
    if (many && Math.abs(dx) > 50) {
      swiped.current = true
      go(shown + (dx < 0 ? 1 : -1))
    }
  }

  // a swipe over a poster isn't a click on it
  function click(e) {
    if (swiped.current) {
      e.preventDefault()
      swiped.current = false
    }
  }

  const label = (i) => t('banner.slide', { n: i + 1, count })

  return (
    <section
      className="banner"
      aria-roledescription="carousel"
      aria-label={t('banner.label')}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setHold(false)}
    >
      <div
        className="slides"
        aria-live={many && auto && !hold ? 'off' : 'polite'}
        onPointerDown={down}
        onPointerUp={up}
        onPointerCancel={() => (startX.current = null)}
        onClickCapture={click}
      >
        {events.map((event, i) => (
          <div
            key={event.slug}
            className={i === shown ? 'slide current' : 'slide'}
            role="group"
            aria-roledescription="slide"
            aria-label={label(i)}
            aria-hidden={i !== shown}
            inert={i !== shown}
          >
            <Slide event={event} lang={lang} first={i === 0} />
          </div>
        ))}
        {many && (
          <>
            <button
              type="button"
              className="b-arrow b-side b-prev"
              aria-label={t('banner.prev')}
              onClick={() => go(shown - 1)}
            >
              ‹
            </button>
            <button
              type="button"
              className="b-arrow b-side b-next"
              aria-label={t('banner.next')}
              onClick={() => go(shown + 1)}
            >
              ›
            </button>
          </>
        )}
      </div>
      {many && (
        <div className="b-nav">
          {/* phones: arrows here instead of beside the poster */}
          <button type="button" className="b-arrow b-row" aria-label={t('banner.prev')} onClick={() => go(shown - 1)}>
            ‹
          </button>
          {/* the slides say it to screen readers */}
          <span className="b-count" aria-hidden="true">
            {shown + 1} / {count}
          </span>
          <button type="button" className="b-arrow b-row" aria-label={t('banner.next')} onClick={() => go(shown + 1)}>
            ›
          </button>
          <button
            type="button"
            className="b-pause"
            aria-label={t(auto ? 'banner.pause' : 'banner.play')}
            title={t(auto ? 'banner.pause' : 'banner.play')}
            onClick={() => setAuto(!auto)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {auto ? <path d="M8 5v14M16 5v14" /> : <path d="M7 5l12 7-12 7z" />}
            </svg>
          </button>
        </div>
      )}
    </section>
  )
}

function Slide({ event, lang, first }) {
  const [title] = pick(event, 'title', lang)
  const to = sectionPath(lang, 'events', event.slug)
  const poster = event.poster
  if (!poster) {
    // no poster: what it would say
    return (
      <Link to={to} className="b-text" draggable={false}>
        <span className="b-title">{title}</span>
        <span>{line(dates(event.startDate, event.endDate, lang), event.venueName)}</span>
      </Link>
    )
  }
  return (
    <Link to={to} className="b-poster" draggable={false}>
      <img
        src={poster.w1200}
        srcSet={srcSet(poster)}
        sizes="(max-width: 760px) 100vw, 30rem"
        width={poster.width}
        height={poster.height}
        alt={pick(poster, 'alt', lang)[0] || title}
        draggable={false}
        fetchPriority={first ? 'high' : undefined}
      />
    </Link>
  )
}
