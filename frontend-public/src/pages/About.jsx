import { useTranslation } from 'react-i18next'
import { pick, srcSet } from '../api.js'
import Contact from '../components/Contact.jsx'
import Markdown from '../components/Markdown.jsx'
import { useLang } from '../routes.js'
import useApi from '../useApi.js'
import usePageTitle from '../usePageTitle.js'

export default function About() {
  const { t } = useTranslation()
  const lang = useLang()
  const page = useApi('pages/about')
  const settings = useApi('settings')
  usePageTitle(t('nav.about'))

  const s = settings.data
  const photo = page.data?.photo
  const [text, textLang] = page.data ? pick(page.data, 'content', lang) : ['', lang]

  return (
    <article className="about">
      <h1 className="page">{t('nav.about')}</h1>
      {page.error && <p role="alert">{t('error')}</p>}
      {/* wide screens: photo left, text and contact right */}
      <div className={photo ? 'about-body with-photo' : 'about-body'}>
        {photo && (
          <img
            className="about-photo"
            src={photo.w1200}
            srcSet={srcSet(photo)}
            sizes="(max-width: 760px) 100vw, 50vw"
            width={photo.width}
            height={photo.height}
            alt={pick(photo, 'alt', lang)[0] || 'Szczątki'}
          />
        )}
        <div>
          <div className="text">
            {text && textLang !== lang && <p className="notice">{t('notTranslated')}</p>}
            {text && (
              <div lang={textLang}>
                <Markdown text={text} />
              </div>
            )}
          </div>
          {s && (s.address || s.email || s.socials.length > 0) && (
            <section className="contact">
              <h2 className="section">{t('about.contact')}</h2>
              <Contact settings={s} />
            </section>
          )}
        </div>
      </div>
    </article>
  )
}
