import { pick } from '../api.js'
import { useLang } from '../routes.js'
import useApi from '../useApi.js'
import Contact from './Contact.jsx'

export default function Footer() {
  const lang = useLang()
  const { data } = useApi('settings')
  const [privacy, privacyLang] = data ? pick(data, 'privacyNote', lang) : ['', lang]
  return (
    <footer className="footer">
      <div className="wrap cols">
        {data && <Contact settings={data} />}
        {privacy && (
          <p className="address" lang={privacyLang}>
            {privacy}
          </p>
        )}
      </div>
    </footer>
  )
}
