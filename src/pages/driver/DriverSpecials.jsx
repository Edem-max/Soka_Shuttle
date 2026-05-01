import { useEffect, useState } from 'react'
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'
import { ScheduleRowSkeleton } from '../../components/ui/Skeleton'

export default function DriverSpecials() {
  const { profile } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!profile?.shuttleId) { setLoading(false); return }
    const q = query(
      collection(db, 'requests'),
      where('assignedShuttleId', '==', profile.shuttleId),
      where('status', '==', 'approved'),
      orderBy('date', 'asc')
    )
    const unsub = onSnapshot(q, (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [profile?.shuttleId])

  if (!profile?.shuttleId) {
    return (
      <div className="min-h-screen bg-cream">
        <NavBar />
        <main className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-amber-50 border border-warning/30 rounded-xl p-6 text-center">
            <p className="font-semibold text-warning">No shuttle assigned to your account.</p>
            <p className="text-sm text-warning/70 mt-1">Contact an admin to assign you to a shuttle.</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-6">Assigned Special Requests</h1>

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading specials…">
            <ScheduleRowSkeleton />
            <ScheduleRowSkeleton />
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-16 text-navy/40">No approved specials assigned to your shuttle.</div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium text-navy text-sm">{r.pickupLocation} → {r.destination}</p>
                    <p className="text-xs text-navy/50 mt-0.5">{r.date} at {r.time} · {r.passengers} passenger{r.passengers !== 1 ? 's' : ''}</p>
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
