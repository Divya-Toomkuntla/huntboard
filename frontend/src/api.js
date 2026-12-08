// All calls to the HuntBoard API live here.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')

export const STATUSES = ['WISHLIST', 'APPLIED', 'INTERVIEW', 'OFFER', 'REJECTED']
export const STATUS_LABEL = { WISHLIST: 'Wishlist', APPLIED: 'Applied', INTERVIEW: 'Interview', OFFER: 'Offer', REJECTED: 'Rejected' }

export function getSession() {
  try { return JSON.parse(localStorage.getItem('huntboard-session')) } catch { return null }
}
export function saveSession(s) {
  try { localStorage.setItem('huntboard-session', JSON.stringify(s)) } catch { /* private mode */ }
}
export function clearSession() {
  try { localStorage.removeItem('huntboard-session') } catch { /* private mode */ }
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {}
  const session = getSession()
  if (session?.token) headers.Authorization = 'Bearer ' + session.token
  if (body) headers['Content-Type'] = 'application/json'

  let res
  try {
    res = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined })
  } catch {
    throw new Error('Cannot reach the server. It may be waking up - wait a minute and try again.')
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error((data && data.message) || 'Something went wrong. Please try again.')
    err.status = res.status
    throw err
  }
  return data
}

// "2026-12-08" in the browser's own time zone, so India time is used
export function dateKey(d = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}
export function showDate(key) {
  if (!key) return ''
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}
