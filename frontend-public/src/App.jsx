import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout.jsx'
import About from './pages/About.jsx'
import EventDetail from './pages/EventDetail.jsx'
import Events from './pages/Events.jsx'
import Gallery from './pages/Gallery.jsx'
import Home from './pages/Home.jsx'
import NotFound from './pages/NotFound.jsx'
import WorkDetail from './pages/WorkDetail.jsx'
import { LANGS, SECTIONS } from './routes.js'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/pl" replace />} />
      {LANGS.map((lang) => (
        <Route key={lang} path={`/${lang}`} element={<Layout lang={lang} />}>
          <Route index element={<Home />} />
          <Route path={SECTIONS.events[lang]} element={<Events />} />
          <Route path={`${SECTIONS.events[lang]}/:slug`} element={<EventDetail />} />
          <Route path={SECTIONS.gallery[lang]} element={<Gallery />} />
          <Route path={`${SECTIONS.gallery[lang]}/:slug`} element={<WorkDetail />} />
          <Route path={SECTIONS.about[lang]} element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      ))}
      <Route element={<Layout lang="pl" />}>
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
