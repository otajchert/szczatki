import { useTranslation } from 'react-i18next'

export default function Footer() {
  const { t } = useTranslation()
  // TODO address, email, socials, privacy note from settings
  return (
    <footer className="footer">
      <div className="wrap cols">
        <p>{t('footer.address')}</p>
        <p>{t('footer.contact')}</p>
        <p>{t('footer.privacy')}</p>
      </div>
    </footer>
  )
}
