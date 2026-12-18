import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { api, resetCsrf } from '../api.js'

export default function Panel({ user, onLogout }) {
  const location = useLocation()

  if (!user) return <Navigate to="/logowanie" state={{ from: location }} replace />

  async function logout() {
    try {
      await api('auth/logout', { method: 'POST' })
    } catch {}
    resetCsrf()
    onLogout()
  }

  return (
    <>
      <nav className="menu" aria-label="Menu">
        <NavLink to="/" end>
          Pulpit
        </NavLink>
        <NavLink to="/wydarzenia">Wydarzenia</NavLink>
        <NavLink to="/prace">Prace</NavLink>
        <NavLink to="/autorzy">Autorzy</NavLink>
        <NavLink to="/typy-prac">Typy prac</NavLink>
        <NavLink to="/o-nas">O nas</NavLink>
        <NavLink to="/ustawienia">Ustawienia</NavLink>
        <NavLink to="/kopia-zapasowa">Kopia zapasowa</NavLink>
        <NavLink to="/zmien-haslo">Zmień hasło</NavLink>
        <button type="button" className="link logout" onClick={logout}>
          Wyloguj
        </button>
      </nav>
      <main className="admin panel">
        <Outlet />
      </main>
    </>
  )
}
