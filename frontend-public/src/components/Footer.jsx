import { useTranslation } from 'react-i18next'

export default function Footer() {
  const { t } = useTranslation()
  // TODO address, email, socials, privacy note from settings
  return (
    <footer className="footer">
      <p>{t('footer')}</p>
    </footer>
  )
}
