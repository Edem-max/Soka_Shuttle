import { useState, useEffect } from 'react'
import { collection, addDoc, query, where, orderBy, onSnapshot, serverTimestamp, updateDoc, doc } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'

const ALERT_STYLES = {
  unavailable: 'bg-red-50 border-error/30 text-error',
  delayed: 'bg-amber-50 border-warning/30 text-warning',
  back: 'bg-green-50 border-success/30 text-success',
}

const LABEL = { unavailable: 'Unavailable', delayed: 'Delayed', back: 'Back Online' }

const QUICK_ACTIONS = [
  { type: 'delayed', label: 'Notify Delay', color: 'bg-warning text-white border-warning', message: 'Shuttle is running behind schedule.' },
  { type: 'unavailable', label: 'Mark Unavailable', color: 'bg-error text-white border-error', message: '' },
  { type: 'back', label: 'Back Online', color: 'bg-success text-white border-success', message: 'Shuttle is back online and running normally.' },
]

export default function DriverAlert() {
  const { user, profile } = useAuth()
  const [form, setForm] = useState({
    type: 'delayed',
    message: '',
    estimatedDuration: '',
    unavailableFrom: '',
    resumeAt: '',
  })
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [sendError, setSendError] = useState('')

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const selectQuick = (action) => {
    setForm((f) => ({
      ...f,
      type: action.type,
      message: action.message,
      unavailableFrom: '',
      resumeAt: '',
      estimatedDuration: '',
    }))
  }

  useEffect(() => {
    if (!profile?.shuttleId) return
    const q = query(
      collection(db, 'alerts'),
      where('shuttleId', '==', profile.shuttleId),
      orderBy('sentAt', 'desc')
    )
    return onSnapshot(q, (snap) => {
      setHistory(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
  }, [profile?.shuttleId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.message.trim()) return
    setLoading(true)
    setSendError('')
    try {
      if (form.type === 'back') {
        const prevActives = history.filter((a) => a.active)
        await Promise.all(prevActives.map((a) => updateDoc(doc(db, 'alerts', a.id), { active: false })))
      }
      await addDoc(collection(db, 'alerts'), {
        driverId: user.uid,
        driverName: profile.name,
        shuttleId: profile.shuttleId,
        type: form.type,
        message: form.message.trim(),
        estimatedDuration: form.estimatedDuration || null,
        unavailableFrom: form.unavailableFrom || null,
        resumeAt: form.resumeAt || null,
        sentAt: serverTimestamp(),
        active: form.type !== 'back',
      })
      setSent(true)
      setForm({ type: 'delayed', message: '', estimatedDuration: '', unavailableFrom: '', resumeAt: '' })
    } catch {
      setSendError('Failed to send alert. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  if (!profile?.shuttleId) {
    return (
      <div className="min-h-screen bg-cream">
        <NavBar />
        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-amber-50 border border-warning/30 rounded-xl p-6 text-center">
            <p className="font-semibold text-warning">No shuttle assigned to your account.</p>
            <p className="text-sm text-warning/70 mt-1">Contact an admin to assign you to a shuttle before sending alerts.</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-2">Send Alert</h1>
        <p className="text-sm text-navy/50 mb-6">Notify students about shuttle availability in real time.</p>

        {sent && (
          <div className="mb-4 bg-green-50 border border-success/30 text-success rounded-lg px-4 py-3 text-sm">
            Alert sent to all students.
            <button className="ml-2 underline" onClick={() => setSent(false)}>Send another</button>
          </div>
        )}

        {/* Quick action buttons */}
        <div className="grid grid-cols-3 gap-3 mb-6">
          {QUICK_ACTIONS.map((a) => (
            <button
              key={a.type}
              type="button"
              onClick={() => selectQuick(a)}
              className={`py-3 rounded-xl text-sm font-semibold border-2 transition-all shadow-sm ${
                form.type === a.type ? a.color : 'bg-white text-navy/60 border-navy/20 hover:border-navy/40'
              }`}
            >
              {a.label}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-navy/10 shadow-sm p-6 space-y-4 mb-8">

          {/* Scheduled unavailability time window */}
          {form.type === 'unavailable' && (
            <div className="bg-red-50 border border-error/20 rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-error">Schedule Unavailability Window</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-error/80 mb-1">Unavailable From</label>
                  <input
                    type="time"
                    value={form.unavailableFrom}
                    onChange={set('unavailableFrom')}
                    className="w-full border border-error/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-error/40 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-error/80 mb-1">Resume At</label>
                  <input
                    type="time"
                    value={form.resumeAt}
                    onChange={set('resumeAt')}
                    className="w-full border border-error/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-error/40 bg-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Delay duration */}
          {form.type === 'delayed' && (
            <div className="bg-amber-50 border border-warning/20 rounded-lg p-4 space-y-3">
              <p className="text-sm font-medium text-warning">Delay Details</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-warning/80 mb-1">Delayed From</label>
                  <input
                    type="time"
                    value={form.unavailableFrom}
                    onChange={set('unavailableFrom')}
                    className="w-full border border-warning/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-warning/40 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-warning/80 mb-1">Expected Resume</label>
                  <input
                    type="time"
                    value={form.resumeAt}
                    onChange={set('resumeAt')}
                    className="w-full border border-warning/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-warning/40 bg-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-warning/80 mb-1">Estimated Delay Duration</label>
                <input
                  type="text"
                  value={form.estimatedDuration}
                  onChange={set('estimatedDuration')}
                  placeholder="e.g. 15 minutes"
                  className="w-full border border-warning/30 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-warning/40 bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-navy mb-1">Message to Students</label>
            <textarea
              rows={3}
              required
              value={form.message}
              onChange={set('message')}
              placeholder="Describe the situation…"
              className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold resize-none"
            />
          </div>

          {sendError && (
            <p className="text-sm text-error bg-red-50 border border-error/30 rounded-lg px-3 py-2">
              {sendError}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className={`w-full py-2.5 rounded-lg font-semibold transition-colors disabled:opacity-50 text-white ${
              form.type === 'back' ? 'bg-success hover:bg-success/90' :
              form.type === 'delayed' ? 'bg-warning hover:bg-warning/90' : 'bg-error hover:bg-error/90'
            }`}
          >
            {loading ? 'Sending…' : `Send ${LABEL[form.type]} Alert`}
          </button>
        </form>

        <h2 className="font-semibold text-navy mb-3">Alert History</h2>
        {history.length === 0 ? (
          <p className="text-navy/40 text-sm">No alerts sent yet.</p>
        ) : (
          <div className="space-y-3">
            {history.map((a) => (
              <div key={a.id} className={`rounded-xl border p-4 text-sm ${ALERT_STYLES[a.type]}`}>
                <div className="flex justify-between items-start">
                  <span className="font-semibold">{LABEL[a.type]}</span>
                  {a.active && <span className="text-xs bg-white/60 px-2 py-0.5 rounded-full">Active</span>}
                </div>
                <p className="mt-1">{a.message}</p>
                {(a.unavailableFrom || a.resumeAt) && (
                  <p className="text-xs mt-1 opacity-70">
                    {a.unavailableFrom && `From ${a.unavailableFrom}`}
                    {a.unavailableFrom && a.resumeAt && ' → '}
                    {a.resumeAt && `Resumes ${a.resumeAt}`}
                  </p>
                )}
                {a.estimatedDuration && <p className="text-xs mt-0.5 opacity-70">Est. delay: {a.estimatedDuration}</p>}
                <p className="text-xs mt-1 opacity-50">{a.sentAt ? a.sentAt.toDate().toLocaleString() : '—'}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
