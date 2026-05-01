import { useEffect, useState, useMemo } from 'react'
import { collection, query, orderBy, onSnapshot, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'
import { RequestRowSkeleton } from '../../components/ui/Skeleton'
import { useToast } from '../../context/ToastContext'

const STATUS_COLORS = {
  pending:              'bg-amber-100 text-warning border-warning/30',
  approved:             'bg-green-100 text-success border-success/30',
  denied:               'bg-red-100 text-error border-error/30',
  cancelled:            'bg-gray-100 text-gray-400 border-gray-200',
  cancellation_pending: 'bg-purple-100 text-purple-600 border-purple-200',
}

const STATUS_LABEL = {
  pending:              'Pending',
  approved:             'Approved',
  denied:               'Denied',
  cancelled:            'Cancelled',
  cancellation_pending: 'Cancellation Req.',
}

const ALL_STATUSES = ['all', 'pending', 'approved', 'denied', 'cancelled', 'cancellation_pending']

export default function AdminRequests() {
  const { user } = useAuth()
  const toast = useToast()
  const [requests, setRequests] = useState([])
  const [selected, setSelected] = useState(null)
  const [shuttleId, setShuttleId] = useState('')
  const [loading, setLoading] = useState(true)
  const [acting, setActing] = useState(false)

  // Filter & search state
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('')

  useEffect(() => {
    const q = query(collection(db, 'requests'), orderBy('submittedAt', 'desc'))
    return onSnapshot(q, (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
  }, [])

  const filtered = useMemo(() => {
    const term = search.toLowerCase().trim()
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false
      if (dateFilter && r.date !== dateFilter) return false
      if (term) {
        return (
          r.studentName?.toLowerCase().includes(term) ||
          r.pickupLocation?.toLowerCase().includes(term) ||
          r.destination?.toLowerCase().includes(term)
        )
      }
      return true
    })
  }, [requests, search, statusFilter, dateFilter])

  const clearFilters = () => { setSearch(''); setStatusFilter('all'); setDateFilter('') }
  const hasFilters = search || statusFilter !== 'all' || dateFilter

  const act = async (status) => {
    if (!selected) return
    setActing(true)
    try {
      await updateDoc(doc(db, 'requests', selected.id), {
        status,
        assignedShuttleId: status === 'approved' ? (shuttleId || null) : null,
        reviewedAt: serverTimestamp(),
        reviewedBy: user.uid,
      })
      setSelected(null)
      setShuttleId('')
      if (status === 'approved') toast.success('Request approved ✓')
      else toast.info('Request denied')
    } catch {
      toast.error('Failed to update request. Please try again.')
    } finally {
      setActing(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <h1 className="font-display text-3xl font-bold text-navy">Request Queue</h1>
          <span className="text-sm text-navy/40">{filtered.length} of {requests.length}</span>
        </div>

        {/* Search + filters */}
        <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-4 mb-4 space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by student name, pickup, or destination…"
            className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
          />
          <div className="flex gap-2 flex-wrap">
            <div className="flex-1 min-w-32">
              <label className="block text-xs text-navy/50 mb-1">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full border border-navy/20 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s === 'all' ? 'All statuses' : STATUS_LABEL[s] ?? s}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-32">
              <label className="block text-xs text-navy/50 mb-1">Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full border border-navy/20 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              />
            </div>
            {hasFilters && (
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="text-xs text-navy/50 hover:text-navy px-3 py-1.5 border border-navy/20 rounded-lg transition-colors"
                >
                  Clear
                </button>
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading requests…">
            <RequestRowSkeleton />
            <RequestRowSkeleton />
            <RequestRowSkeleton />
            <RequestRowSkeleton />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-navy/40">
            {hasFilters ? 'No requests match your filters.' : 'No requests yet.'}
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((r) => (
              <button
                key={r.id}
                onClick={() => { setSelected(r); setShuttleId(r.assignedShuttleId ?? '') }}
                className="w-full text-left bg-white rounded-xl border border-navy/10 shadow-sm p-4 hover:border-gold/50 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium text-navy text-sm truncate">{r.studentName} — {r.pickupLocation} → {r.destination}</p>
                    <p className="text-xs text-navy/50 mt-0.5">{r.date} at {r.time} · {r.passengers} pax</p>
                  </div>
                  <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[r.status] ?? STATUS_COLORS.pending}`}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>

      {selected && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setSelected(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-4">
              <h2 className="font-display text-xl font-bold text-navy">Request Detail</h2>
              <button onClick={() => setSelected(null)} className="text-navy/40 hover:text-navy text-2xl leading-none">×</button>
            </div>

            <dl className="space-y-2 text-sm mb-5">
              <Row label="Student" value={selected.studentName} />
              <Row label="Pickup" value={selected.pickupLocation} />
              <Row label="Destination" value={selected.destination} />
              <Row label="Date & Time" value={`${selected.date} at ${selected.time}`} />
              <Row label="Passengers" value={selected.passengers} />
              {selected.notes && <Row label="Notes" value={selected.notes} />}
              <Row label="Status" value={
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS_COLORS[selected.status]}`}>
                  {STATUS_LABEL[selected.status] ?? selected.status}
                </span>
              } />
            </dl>

            {selected.status === 'pending' && (
              <>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-navy mb-1">Assign Shuttle (optional)</label>
                  <select
                    value={shuttleId}
                    onChange={(e) => setShuttleId(e.target.value)}
                    className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
                  >
                    <option value="">— unassigned —</option>
                    <option value="shuttle-1">Shuttle One</option>
                    <option value="shuttle-2">Shuttle Two</option>
                  </select>
                </div>
                <div className="flex gap-3">
                  <button onClick={() => act('approved')} disabled={acting} className="flex-1 bg-success text-white py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50">
                    Approve
                  </button>
                  <button onClick={() => act('denied')} disabled={acting} className="flex-1 bg-error text-white py-2 rounded-lg font-medium hover:opacity-90 disabled:opacity-50">
                    Deny
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex gap-3">
      <dt className="w-28 shrink-0 text-navy/50 font-medium">{label}</dt>
      <dd className="text-navy">{value}</dd>
    </div>
  )
}
