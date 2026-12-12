import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { api, setOnDiskFull, setOnUnauthorized } from './api.js'
import Panel from './components/Panel.jsx'
import Popup from './components/Popup.jsx'
import ThemeButton from './components/ThemeButton.jsx'
import AboutUs from './pages/AboutUs.jsx'
import Authors from './pages/Authors.jsx'
import Backup from './pages/Backup.jsx'
import ChangePassword from './pages/ChangePassword.jsx'
import Dashboard from './pages/Dashboard.jsx'
import EventForm from './pages/EventForm.jsx'
import Events from './pages/Events.jsx'
import Forgot from './pages/Forgot.jsx'
import Login from './pages/Login.jsx'
import SetPassword from './pages/SetPassword.jsx'
import Settings from './pages/Settings.jsx'
import Types from './pages/Types.jsx'
import WorkForm from './pages/WorkForm.jsx'
import Works from './pages/Works.jsx'

function gb(bytes) {
  return `${(bytes / 1e9).toLocaleString('pl-PL', { maximumFractionDigits: 1 })} GB`
}

export default function App() {
  // undefined = still asking the backend
  const [user, setUser] = useState(undefined)
  // { used: percent, free: bytes } after adding something on a nearly full server
  const [disk, setDisk] = useState(null)

  useEffect(() => {
    setOnUnauthorized(() => setUser(null))
    setOnDiskFull((used, free) => setDisk({ used, free }))
    api('auth/me')
      .then((me) => setUser(me.email))
      .catch(() => setUser(null))
  }, [])

  if (user === undefined) return null

  return (
    <>
      <header className="brand">
        Panel administracyjny Szczątki
        <ThemeButton />
      </header>
      <Routes>
        <Route path="logowanie" element={<Login user={user} onLogin={setUser} />} />
        <Route path="nie-pamietam-hasla" element={<Forgot />} />
        <Route path="ustaw-haslo" element={<SetPassword />} />
        <Route element={<Panel user={user} onLogout={() => setUser(null)} />}>
          <Route index element={<Dashboard user={user} />} />
          <Route path="wydarzenia" element={<Events />} />
          <Route path="wydarzenia/nowe" element={<EventForm />} />
          <Route path="wydarzenia/:id" element={<EventForm />} />
          <Route path="prace" element={<Works />} />
          <Route path="prace/nowa" element={<WorkForm />} />
          <Route path="prace/:id" element={<WorkForm />} />
          <Route path="autorzy" element={<Authors />} />
          <Route path="typy-prac" element={<Types />} />
          <Route path="o-nas" element={<AboutUs />} />
          <Route path="ustawienia" element={<Settings />} />
          <Route path="kopia-zapasowa" element={<Backup />} />
          <Route path="zmien-haslo" element={<ChangePassword />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      {disk && (
        <Popup
          title="Na serwerze kończy się miejsce"
          lines={[
            `Dysk serwera jest zajęty w ${disk.used}%, wolne: ${gb(disk.free)}.`,
            'To, co właśnie dodano, jest zapisane. Gdy miejsce się skończy, nie da się dodawać zdjęć, a kopie zapasowe przestaną się robić.',
            'Daj znać osobie, która opiekuje się serwerem.',
          ]}
          onClose={() => setDisk(null)}
        />
      )}
    </>
  )
}
