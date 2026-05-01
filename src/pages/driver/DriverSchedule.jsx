import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'
import { ScheduleRowSkeleton } from '../../components/ui/Skeleton'

export default function DriverSchedule() {
  const { user, profile } = useAuth()
  const [specials, setSpecials] = useState([])
  const [crowdAlerts, setCrowdAlerts] = useState([])
  const [loading, setLoading] = useState(true)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    if (!profile?.shuttleId) { setLoading(false); return }
    const q = query(
      collection(db, 'requests'),
      where('assignedShuttleId', '==', profile.shuttleId),
      where('status', '==', 'approved'),
      where('date', '==', today)
    )
    const unsub = onSnapshot(q, (snap) => {
      setSpecials(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [profile?.shuttleId, today])

  useEffect(() => {
    const q = query(collection(db, 'crowdAlerts'), where('status', '==', 'active'))
    const unsub = onSnapshot(q, (snap) => {
      setCrowdAlerts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return unsub
  }, [])

  const acknowledge = async (alertId) => {
    try {
      await updateDoc(doc(db, 'crowdAlerts', alertId), {
        status: 'acknowledged',
        acknowledgedBy: user.uid,
        acknowledgedAt: serverTimestamp(),
      })
    } catch {
      // acknowledged button will re-appear on failure since status stays 'active'
    }
  }

  if (!profile?.shuttleId) {
    return (
      <div className="min-h-screen bg-cream">
        <NavBar />
        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-amber-50 border border-warning/30 rounded-xl p-6 text-center">
            <p className="font-semibold text-warning">No shuttle assigned to your account.</p>
            <p className="text-sm text-warning/70 mt-1">Contact an admin to assign you to a shuttle before viewing your schedule.</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-1">Today's Schedule</h1>
        <p className="text-sm text-navy/60 mb-6">{today} · {profile?.shuttleId ?? '—'}</p>

        {/* Crowd alerts — shown prominently if any are active */}
        {crowdAlerts.length > 0 && (
          <div className="mb-6">
            <h2 className="font-semibold text-navy mb-3 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-warning animate-pulse inline-block" />
              Student Crowd Reports
            </h2>
            <div className="space-y-3">
              {crowdAlerts.map((a) => (
                <div
                  key={a.id}
                  className={`rounded-xl border-2 p-4 flex items-start justify-between gap-3 ${
                    a.needsBigVan
                      ? 'bg-amber-50 border-warning'
                      : 'bg-blue-50 border-blue-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="font-semibold text-sm text-navy">{a.stopLocation}</span>
                      {a.needsBigVan && (
                        <span className="text-xs bg-warning text-white px-2 py-0.5 rounded-full font-medium">
                          Big Van Needed
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-navy/70">
                      <strong>{a.count}</strong> student{a.count !== 1 ? 's' : ''} waiting · reported by {a.studentName}
                    </p>
                  </div>
                  <button
                    onClick={() => acknowledge(a.id)}
                    className="shrink-0 text-xs bg-navy text-white px-3 py-1.5 rounded-lg font-medium hover:bg-navy/90 transition-colors"
                  >
                    Acknowledged
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Standard service info */}
        <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5 mb-6">
          <h2 className="font-semibold text-navy mb-2">Standard Service</h2>
          <p className="text-sm text-navy/60">
            Operating on regular route during service hours.<br />
            Weekdays: 8:00 AM – 10:00 PM · Weekends: 9:00 AM – 8:00 PM
          </p>
        </div>

        {/* Special requests today */}
        <h2 className="font-semibold text-navy mb-3">Special Requests Today</h2>
        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading schedule…">
            <ScheduleRowSkeleton />
            <ScheduleRowSkeleton />
          </div>
        ) : specials.length === 0 ? (
          <div className="text-center py-12 text-navy/40 bg-white rounded-xl border border-navy/10">
            No special requests assigned for today.
          </div>
        ) : (
          <div className="space-y-3">
            {specials.sort((a, b) => a.time.localeCompare(b.time)).map((r) => (
              <div key={r.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-navy text-sm">{r.pickupLocation} → {r.destination}</p>
                    <p className="text-xs text-navy/50 mt-0.5">{r.time} · {r.passengers} passenger{r.passengers !== 1 ? 's' : ''}</p>
                  </div>
                  <span className="text-xs text-navy/50">{r.studentName}</span>
                </div>
                {r.notes && <p className="text-xs text-navy/40 mt-2 italic">{r.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
