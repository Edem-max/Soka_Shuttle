import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'
import SwipeToDismiss from '../../components/layout/SwipeToDismiss'

const STATUS_COLORS = {
  active: 'bg-green-100 text-success border-success/30',
  unavailable: 'bg-red-100 text-error border-error/30',
  delayed: 'bg-amber-100 text-warning border-warning/30',
}

const ALERT_BANNER = {
  unavailable: 'bg-red-50 border-error text-error',
  delayed: 'bg-amber-50 border-warning text-warning',
  back: 'bg-green-50 border-success text-success',
}

const ALERT_LABEL = {
  unavailable: 'Shuttle Unavailable',
  delayed: 'Shuttle Delayed',
  back: 'Back Online',
}

const STOP_LOCATIONS = [
  'Main Gate',
  'Student Housing — Block A',
  'Student Housing — Block B',
  'Academic Building',
  'Sports Complex',
  'Dining Hall',
  'Library',
]

export default function StudentHome() {
  const { user, profile } = useAuth()
  const [shuttles, setShuttles] = useState([])
  const [activeAlerts, setActiveAlerts] = useState([])
  const [dismissed, setDismissed] = useState(new Set())
  const [dismissedAnnouncements, setDismissedAnnouncements] = useState(new Set())
  const [showCrowdModal, setShowCrowdModal] = useState(false)
  const [crowdForm, setCrowdForm] = useState({ stop: STOP_LOCATIONS[0], count: '' })
  const [crowdSent, setCrowdSent] = useState(false)
  const [crowdLoading, setCrowdLoading] = useState(false)
  const [crowdError, setCrowdError] = useState('')

  const [announcements, setAnnouncements] = useState([])

  useEffect(() => {
    const unsub1 = onSnapshot(collection(db, 'shuttles'), (snap) => {
      setShuttles(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    const unsub2 = onSnapshot(query(collection(db, 'alerts'), where('active', '==', true)), (snap) => {
      setActiveAlerts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    const unsub3 = onSnapshot(query(collection(db, 'announcements'), where('active', '==', true)), (snap) => {
      setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return () => { unsub1(); unsub2(); unsub3() }
  }, [])

  const now = new Date()
  const day = now.getDay()
  const isWeekend = day === 0 || day === 6
  const hours = isWeekend ? '9:00 AM – 8:00 PM' : '8:00 AM – 10:00 PM'
  const currentHour = now.getHours()
  const open = isWeekend
    ? currentHour >= 9 && currentHour < 20
    : currentHour >= 8 && currentHour < 22

  const visibleAlerts = activeAlerts.filter((a) => !dismissed.has(a.id))
  const visibleAnnouncements = announcements.filter((a) => !dismissedAnnouncements.has(a.id))

  const handleCrowdSubmit = async (e) => {
    e.preventDefault()
    const count = Number(crowdForm.count)
    if (!count || count < 1) {
      setCrowdError('Please enter a valid number of students.')
      return
    }
    setCrowdError('')
    setCrowdLoading(true)
    try {
      await addDoc(collection(db, 'crowdAlerts'), {
        studentId: user.uid,
        studentName: profile.name,
        stopLocation: crowdForm.stop,
        count,
        needsBigVan: count > 7,
        status: 'active',
        createdAt: serverTimestamp(),
        acknowledgedBy: null,
      })
      setCrowdSent(true)
      setCrowdForm({ stop: STOP_LOCATIONS[0], count: '' })
    } catch {
      setCrowdError('Failed to send report. Please try again.')
    } finally {
      setCrowdLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />

      {/* Announcement banners */}
      {visibleAnnouncements.map((a) => (
        <SwipeToDismiss
          key={a.id}
          onDismiss={() => setDismissedAnnouncements((s) => new Set([...s, a.id]))}
        >
          <div className="bg-navy/95 text-white px-4 py-3 flex items-start justify-between border-b border-white/10">
            <div>
              <span className="font-semibold text-sm text-gold">{a.title}</span>
              <p className="text-sm mt-0.5 text-white/80">{a.message}</p>
            </div>
          </div>
        </SwipeToDismiss>
      ))}

      {/* Active alert banners */}
      {visibleAlerts.map((alert) => (
        <SwipeToDismiss
          key={alert.id}
          onDismiss={() => setDismissed((s) => new Set([...s, alert.id]))}
        >
          <div className={`border-b-2 px-4 py-3 flex items-start justify-between ${ALERT_BANNER[alert.type]}`}>
            <div>
              <span className="font-semibold text-sm">{ALERT_LABEL[alert.type]}</span>
              {alert.message && <p className="text-sm mt-0.5">{alert.message}</p>}
              {(alert.unavailableFrom || alert.resumeAt) && (
                <p className="text-xs mt-0.5 opacity-70">
                  {alert.unavailableFrom && `From ${alert.unavailableFrom}`}
                  {alert.unavailableFrom && alert.resumeAt && ' → '}
                  {alert.resumeAt && `Resumes at ${alert.resumeAt}`}
                </p>
              )}
              {alert.estimatedDuration && (
                <p className="text-xs mt-0.5 opacity-70">Est. delay: {alert.estimatedDuration}</p>
              )}
            </div>
            <button
              onClick={() => setDismissed((s) => new Set([...s, alert.id]))}
              className="ml-4 text-lg leading-none opacity-60 hover:opacity-100"
            >
              ×
            </button>
          </div>
        </SwipeToDismiss>
      ))}

      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="flex items-start justify-between mb-1">
          <h1 className="font-display text-3xl font-bold text-navy">Shuttle Status</h1>
          <button
            onClick={() => { setShowCrowdModal(true); setCrowdSent(false) }}
            className="flex items-center gap-1.5 bg-navy text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-navy/90 transition-colors"
          >
            <span className="text-base">🚏</span> Report Crowd
          </button>
        </div>
        <p className="text-navy/60 text-sm mb-6">
          Today's hours ({isWeekend ? 'Weekend' : 'Weekday'}): <strong>{hours}</strong>
          &nbsp;·&nbsp;
          <span className={open ? 'text-success font-medium' : 'text-error font-medium'}>
            {open ? 'Currently Open' : 'Currently Closed'}
          </span>
        </p>

        {/* Shuttle cards */}
        <div className="grid gap-4 sm:grid-cols-2">
          {shuttles.length === 0 ? (
            <p className="text-navy/40 col-span-2 text-sm">No shuttle data available.</p>
          ) : (
            shuttles.map((s) => (
              <div key={s.id} className="bg-white rounded-xl shadow-sm border border-navy/10 p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-display text-lg font-semibold text-navy">{s.name}</h2>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_COLORS[s.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {s.status}
                  </span>
                </div>
                <p className="text-sm text-navy/60">Driver: {s.driverName || '—'}</p>
                <p className="text-sm text-navy/60">Trips today: {s.tripsToday ?? 0}</p>
              </div>
            ))
          )}
        </div>

        {/* Operating hours */}
        <div className="mt-8 bg-white rounded-xl border border-navy/10 shadow-sm p-5">
          <h2 className="font-display text-lg font-semibold text-navy mb-2">Operating Hours</h2>
          <div className="text-sm text-navy/70 space-y-1">
            <p><span className="font-medium">Monday – Friday</span>: 8:00 AM – 10:00 PM</p>
            <p><span className="font-medium">Saturday – Sunday</span>: 9:00 AM – 8:00 PM</p>
            <p className="mt-2 text-navy/50">Coverage: within 5 miles of campus (Aliso Viejo, CA)</p>
          </div>
        </div>
      </main>

      {/* Crowd Alert Modal */}
      {showCrowdModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setShowCrowdModal(false)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-xl font-bold text-navy">Report Crowd at Stop</h2>
              <button onClick={() => setShowCrowdModal(false)} className="text-navy/40 hover:text-navy text-2xl leading-none">×</button>
            </div>

            {crowdSent ? (
              <div className="text-center py-4">
                <p className="text-4xl mb-3">✅</p>
                <p className="font-semibold text-navy">Report sent to drivers!</p>
                <p className="text-sm text-navy/50 mt-1">They'll send the big van if needed.</p>
                <button
                  onClick={() => setShowCrowdModal(false)}
                  className="mt-4 w-full bg-navy text-white py-2 rounded-lg font-medium"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleCrowdSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Your Stop Location</label>
                  <select
                    value={crowdForm.stop}
                    onChange={(e) => setCrowdForm((f) => ({ ...f, stop: e.target.value }))}
                    className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
                  >
                    {STOP_LOCATIONS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-navy mb-1">Number of Students at Stop</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={50}
                    value={crowdForm.count}
                    onChange={(e) => setCrowdForm((f) => ({ ...f, count: e.target.value }))}
                    placeholder="How many students are waiting?"
                    className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
                  />
                  {Number(crowdForm.count) > 7 && (
                    <p className="text-xs text-warning font-medium mt-1.5 flex items-center gap-1">
                      <span>⚠️</span> More than 7 students — big van will be requested
                    </p>
                  )}
                </div>

                {crowdError && (
                  <p className="text-sm text-error bg-red-50 border border-error/30 rounded-lg px-3 py-2">
                    {crowdError}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={crowdLoading}
                  className="w-full bg-navy text-white py-2.5 rounded-lg font-medium hover:bg-navy/90 transition-colors disabled:opacity-50"
                >
                  {crowdLoading ? 'Sending…' : 'Notify Drivers'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
