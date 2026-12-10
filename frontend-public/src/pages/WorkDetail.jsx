import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { pick } from '../api.js'
import Markdown from '../components/Markdown.jsx'
import { useLang } from '../routes.js'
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
  return <Work work={data} />
}

// "a · b", empty parts left out
function line(...parts) {
  return parts.filter(Boolean).join(' · ')
}

function Work({ work }) {
  const { t } = useTranslation()
  const lang = useLang()
  const [title] = pick(work, 'title', lang)
  const [description, descriptionLang] = pick(work, 'description', lang)
  const [technique] = pick(work, 'technique', lang)
  const type = work.type ? pick(work.type, 'name', lang)[0] : ''
  const [main, ...rest] = work.images
  // TODO alt texts are edited in the admin later, title until then
  const alt = (img) => pick(img, 'alt', lang)[0] || title
  usePageTitle(title)

  return (
    <article className="work">
      {main && (
        <a href={main.w2000} className="main-image">
          <img src={main.w1200} width={main.width} height={main.height} alt={alt(main)} loading="lazy" />
        </a>
      )}
      {rest.length > 0 && (
        <ul className="photos">
          {rest.map((img) => (
            <li key={img.w400}>
              <a href={img.w2000}>
                <img src={img.w400} width={img.width} height={img.height} alt={alt(img)} loading="lazy" />
              </a>
            </li>
          ))}
        </ul>
      )}
      <h1>{title}</h1>
      <p>{work.authors.join(', ')}</p>
      <p>{line(work.year, type)}</p>
      {(technique || work.dimensions) && <p>{line(technique, work.dimensions)}</p>}
      {description && descriptionLang !== lang && <p className="notice">{t('notTranslated')}</p>}
      {description && (
        <div className="description" lang={descriptionLang}>
          <Markdown text={description} />
        </div>
      )}
    </article>
  )
}
