import { useEffect, useState } from 'react'
import { api, clearSession, getSession, saveSession } from './api.js'
import Login from './Login.jsx'
import Board from './Board.jsx'

export default function App() {
  const [session, setSession] = useState(getSession())

  function logout() { clearSession(); setSession(null) }

  // If the saved token is old or wrong, forget it
  useEffect(() => {
    if (!session) return
    api('/api/auth/me').catch(err => { if (err.status === 401) logout() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function login(s) { saveSession(s); setSession(s) }

  return (
    <>
      <header className="top">
        <span className="brand"><span className="mark" aria-hidden="true"><i /><i /><i /></span> HuntBoard</span>
        {session && (
          <div className="who">
            <span className="muted">{session.name}</span>
            <button className="ghost" onClick={logout}>Log out</button>
          </div>
        )}
      </header>
      <main>{session ? <Board /> : <Login onLogin={login} />}</main>
      <footer>Portfolio project by Divya Toomkuntla. React, Node.js, Express, MongoDB.</footer>
    </>
  )
}
