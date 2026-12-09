import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { api, setOnUnauthorized } from './api.js'
import Panel from './components/Panel.jsx'
import ChangePassword from './pages/ChangePassword.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Forgot from './pages/Forgot.jsx'
import Login from './pages/Login.jsx'
import SetPassword from './pages/SetPassword.jsx'

export default function App() {
  // undefined = still asking the backend
  const [user, setUser] = useState(undefined)

  useEffect(() => {
    setOnUnauthorized(() => setUser(null))
    api('auth/me')
      .then((me) => setUser(me.email))
      .catch(() => setUser(null))
  }, [])

  if (user === undefined) return null

  return (
    <>
      <header className="brand">Panel administracyjny Szczątki</header>
      <Routes>
        <Route path="logowanie" element={<Login user={user} onLogin={setUser} />} />
        <Route path="nie-pamietam-hasla" element={<Forgot />} />
        <Route path="ustaw-haslo" element={<SetPassword />} />
        <Route element={<Panel user={user} onLogout={() => setUser(null)} />}>
          <Route index element={<Dashboard user={user} />} />
          <Route path="zmien-haslo" element={<ChangePassword />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
