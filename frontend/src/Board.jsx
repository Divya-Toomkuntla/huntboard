import { useEffect, useState } from 'react'
import { api, dateKey, showDate, STATUSES, STATUS_LABEL } from './api.js'

const EMPTY = { company: '', role: '', link: '', status: 'WISHLIST', appliedDate: '', followUpDate: '', notes: '' }

export default function Board() {
  const [items, setItems] = useState(null)
  const [stats, setStats] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [editing, setEditing] = useState(null)   // id being edited, or null
  const [showForm, setShowForm] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const today = dateKey()

  async function load() {
    try {
      const [list, st] = await Promise.all([
        api('/api/applications'),
        api('/api/applications/stats?today=' + today),
      ])
      setItems(list); setStats(st)
    } catch (e) { setError(e.message) }
  }
  useEffect(() => { load() /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [])

  const set = k => e => setForm({ ...form, [k]: e.target.value })

  function openAdd() { setEditing(null); setForm(EMPTY); setShowForm(true); setError('') }
  function openEdit(a) {
    setEditing(a.id)
    setForm({ company: a.company, role: a.role, link: a.link || '', status: a.status,
              appliedDate: a.appliedDate || '', followUpDate: a.followUpDate || '', notes: a.notes || '' })
    setShowForm(true); setError('')
    window.scrollTo(0, 0)
  }
  function closeForm() { setShowForm(false); setEditing(null); setForm(EMPTY) }

  async function save(e) {
    e.preventDefault()
    setError(''); setBusy(true)
    try {
      if (editing) await api('/api/applications/' + editing, { method: 'PUT', body: form })
      else await api('/api/applications', { method: 'POST', body: form })
      closeForm()
      await load()
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }

  async function move(a, status) {
    setError('')
    try { await api(`/api/applications/${a.id}/status`, { method: 'PATCH', body: { status, today } }) } catch (e) { setError(e.message) }
    load()
  }

  async function remove(a) {
    if (!window.confirm(`Delete ${a.company} - ${a.role}?`)) return
    setError('')
    try { await api('/api/applications/' + a.id, { method: 'DELETE' }) } catch (e) { setError(e.message) }
    load()
  }

  async function doneFollowUp(a) {
    setError('')
    try {
      await api('/api/applications/' + a.id, { method: 'PUT', body: { ...a, followUpDate: '' } })
    } catch (e) { setError(e.message) }
    load()
  }

  if (!items || !stats) return <p className={error ? 'error' : 'muted'}>{error || 'Loading your board... The first visit can take up to a minute while the free server wakes up.'}</p>

  const due = items.filter(a => ['WISHLIST', 'APPLIED', 'INTERVIEW'].includes(a.status) && a.followUpDate && a.followUpDate <= today)

  return (
    <>
      <div className="bar">
        <h1>Your board</h1>
        <button className="primary" onClick={showForm ? closeForm : openAdd}>{showForm ? 'Close' : 'Add a job'}</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}

      <div className="stats">
        <div><b>{stats.total}</b><span>total</span></div>
        <div><b>{stats.byStatus.APPLIED}</b><span>applied</span></div>
        <div><b>{stats.byStatus.INTERVIEW}</b><span>interviews</span></div>
        <div><b>{stats.byStatus.OFFER}</b><span>offers</span></div>
        <div className={stats.followUpsDue ? 'alert' : ''}><b>{stats.followUpsDue}</b><span>follow-ups due</span></div>
      </div>

      {showForm && (
        <form onSubmit={save} className="panel grid-form">
          <h2>{editing ? 'Change this job' : 'Add a job'}</h2>
          <label>Company<input value={form.company} onChange={set('company')} maxLength={100} required /></label>
          <label>Role<input value={form.role} onChange={set('role')} maxLength={100} required /></label>
          <label>Job link (optional)<input type="url" value={form.link} onChange={set('link')} placeholder="https://" /></label>
          <label>Status
            <select value={form.status} onChange={set('status')}>
              {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </label>
          <label>Applied on<input type="date" value={form.appliedDate} onChange={set('appliedDate')} /></label>
          <label>Follow up on<input type="date" value={form.followUpDate} onChange={set('followUpDate')} min={form.appliedDate || undefined} /></label>
          <label className="wide">Notes (optional)<textarea value={form.notes} onChange={set('notes')} maxLength={1000} rows={3} /></label>
          <div className="form-actions wide">
            <button className="primary" disabled={busy}>{busy ? 'Saving...' : editing ? 'Save changes' : 'Add job'}</button>
            <button type="button" className="ghost" onClick={closeForm}>Cancel</button>
          </div>
        </form>
      )}

      {due.length > 0 && (
        <div className="due">
          <h2>Follow up now</h2>
          <ul>
            {due.map(a => (
              <li key={a.id}>
                <span><b>{a.company}</b> <span className="muted">{a.role}, due {showDate(a.followUpDate)}</span></span>
                <button className="ghost" onClick={() => doneFollowUp(a)}>Done</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {items.length === 0 && <p className="muted">Nothing here yet. Click <b>Add a job</b> to put your first application on the board.</p>}

      <div className="board">
        {STATUSES.map(status => {
          const col = items.filter(a => a.status === status)
          return (
            <section key={status} className="column" aria-label={STATUS_LABEL[status]}>
              <h3>{STATUS_LABEL[status]} <span className="count">{col.length}</span></h3>
              {col.map(a => (
                <article key={a.id} className="card">
                  <b>{a.company}</b>
                  <span>{a.role}</span>
                  {a.appliedDate && <small className="muted">Applied {showDate(a.appliedDate)}</small>}
                  {a.followUpDate && <small className={a.followUpDate <= today && ['WISHLIST', 'APPLIED', 'INTERVIEW'].includes(a.status) ? 'overdue' : 'muted'}>Follow up {showDate(a.followUpDate)}</small>}
                  {a.notes && <small className="notes">{a.notes}</small>}
                  {a.link && <a className="link" href={a.link} target="_blank" rel="noopener noreferrer">Open job post</a>}
                  <div className="card-actions">
                    <select aria-label={`Move ${a.company}`} value={a.status} onChange={e => move(a, e.target.value)}>
                      {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
                    </select>
                    <button className="ghost small" onClick={() => openEdit(a)}>Edit</button>
                    <button className="ghost small" onClick={() => remove(a)}>Delete</button>
                  </div>
                </article>
              ))}
              {col.length === 0 && <p className="empty">Empty</p>}
            </section>
          )
        })}
      </div>
    </>
  )
}
