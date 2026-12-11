import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router'
import { pick } from '../api.js'
import Markdown from '../components/Markdown.jsx'
import { line } from '../format.js'
import { sectionPath, useLang } from '../routes.js'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'
import NotFound from './NotFound.jsx'

export default function WorkDetail() {
  const { t } = useTranslation()
  const { slug } = useParams()
  const { data, error } = useApi(`works/${encodeURIComponent(slug)}`)

  if (error === 'NOT_FOUND') return <NotFound />
  if (error) return <p role="alert">{t('error')}</p>
  if (!data) return null
  return <Work key={data.slug} work={data} />
}

function Work({ work }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [title] = pick(work, 'title', lang)
  const [description, descriptionLang] = pick(work, 'description', lang)
  const [technique] = pick(work, 'technique', lang)
  const type = work.type ? pick(work.type, 'name', lang)[0] : ''
  // big photo on top, thumbnails switch it
  const [shown, setShown] = useState(0)
  const main = work.images[shown]
  // TODO alt texts are edited in the admin later, title until then
  const alt = (img) => pick(img, 'alt', lang)[0] || title
  usePageTitle(title)

  // TODO full screen viewer later, for now the big photo opens the 2000 px file
  return (
    <article className="work">
      {main && (
        <a href={main.w2000} className="main-image">
          <img src={main.w1200} width={main.width} height={main.height} alt={alt(main)} />
        </a>
      )}
      {work.images.length > 1 && (
        <ul className="thumbs">
          {work.images.map((img, i) => (
            <li key={img.w400}>
              <button type="button" aria-pressed={i === shown} onClick={() => setShown(i)}>
                <span className="cell">
                  <img
                    src={img.w400}
                    width={img.width}
                    height={img.height}
                    alt={t('photo', { n: i + 1 })}
                    loading="lazy"
                  />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="info">
        <div className="meta">
          <h1>{title}</h1>
          <p>{work.authors.join(', ')}</p>
          <p>{line(work.year, type)}</p>
          {(technique || work.dimensions) && <p>{line(technique, work.dimensions)}</p>}
          {work.events.length > 0 && (
            <p className="events">
              {t('work.events')}:{' '}
              {work.events.map((e, i) => (
                <span key={e.slug}>
                  {i > 0 && ', '}
                  <Link to={sectionPath(lang, 'events', e.slug)}>{pick(e, 'title', lang)[0]}</Link>
                </span>
              ))}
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
    </article>
  )
}
