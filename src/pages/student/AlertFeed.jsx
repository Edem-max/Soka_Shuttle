import { useEffect, useState } from 'react'
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import NavBar from '../../components/layout/NavBar'
import SwipeToDismiss from '../../components/layout/SwipeToDismiss'
import { AlertHistoryCardSkeleton } from '../../components/ui/Skeleton'

const ALERT_STYLES = {
  unavailable: 'bg-red-50 border-error/30 text-error',
  delayed: 'bg-amber-50 border-warning/30 text-warning',
  back: 'bg-green-50 border-success/30 text-success',
}

const ALERT_LABEL = { unavailable: 'Unavailable', delayed: 'Delayed', back: 'Back Online' }

export default function AlertFeed() {
  const [alerts, setAlerts] = useState([])
  const [dismissed, setDismissed] = useState(new Set())
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const q = query(collection(db, 'alerts'), orderBy('sentAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      setAlerts(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    return unsub
  }, [])

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-6">Alert History</h1>

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading alerts…">
            <AlertHistoryCardSkeleton />
            <AlertHistoryCardSkeleton />
            <AlertHistoryCardSkeleton />
          </div>
        ) : alerts.length === 0 ? (
          <div className="text-center py-16 text-navy/40">No alerts have been sent yet.</div>
        ) : (
          <div className="space-y-3">
            {alerts.filter((a) => !dismissed.has(a.id)).map((a) => (
              <SwipeToDismiss
                key={a.id}
                onDismiss={() => setDismissed((s) => new Set([...s, a.id]))}
              >
                <div className={`rounded-xl border p-4 ${ALERT_STYLES[a.type]}`}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-semibold text-sm">{ALERT_LABEL[a.type]} — {a.shuttleId}</span>
                    {a.active && (
                      <span className="text-xs bg-white/60 px-2 py-0.5 rounded-full font-medium">Active</span>
                    )}
                  </div>
                  <p className="text-sm">{a.message}</p>
                  {a.estimatedDuration && (
                    <p className="text-xs mt-1 opacity-70">Duration: {a.estimatedDuration}</p>
                  )}
                  <p className="text-xs mt-1 opacity-50">
                    Sent by {a.driverName} · {a.sentAt ? a.sentAt.toDate().toLocaleString() : '—'}
                  </p>
                </div>
              </SwipeToDismiss>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
