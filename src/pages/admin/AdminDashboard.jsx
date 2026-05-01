import { useEffect, useState } from 'react'
import { collection, query, where, onSnapshot, doc, updateDoc, writeBatch, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'
import { AdminStatSkeleton, ShuttleCardSkeleton, AdminDriverRowSkeleton } from '../../components/ui/Skeleton'
import { useToast } from '../../context/ToastContext'

const STATUS_COLORS = {
  active:      'bg-green-100 text-success border-success/30',
  unavailable: 'bg-red-100 text-error border-error/30',
  delayed:     'bg-amber-100 text-warning border-warning/30',
}

const SHUTTLE_OPTIONS = [
  { value: '',          label: '— Unassigned —' },
  { value: 'shuttle-1', label: 'Shuttle One' },
  { value: 'shuttle-2', label: 'Shuttle Two' },
]

export default function AdminDashboard() {
  const { user, profile } = useAuth()
  const toast = useToast()
  const [loading, setLoading]             = useState(true)
  const [shuttles, setShuttles]           = useState([])
  const [drivers, setDrivers]             = useState([])
  const [cancellations, setCancellations] = useState([])
  const [pendingCount, setPendingCount]   = useState(0)
  const [todayApproved, setTodayApproved] = useState(0)
  const [assigning, setAssigning]         = useState(null)
  const [cancelActing, setCancelActing]   = useState(null)

  // Announcements
  const [announcements, setAnnouncements]       = useState([])
  const [announcementForm, setAnnouncementForm] = useState({ title: '', message: '' })
  const [posting, setPosting]       = useState(false)
  const [showAnnForm, setShowAnnForm] = useState(false)

  const today = new Date().toISOString().split('T')[0]

  useEffect(() => {
    const unsub1 = onSnapshot(collection(db, 'shuttles'), (snap) => {
      setShuttles(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
    const unsub2 = onSnapshot(
      query(collection(db, 'requests'), where('status', '==', 'pending')),
      (snap) => setPendingCount(snap.size))
    const unsub3 = onSnapshot(
      query(collection(db, 'requests'), where('status', '==', 'approved'), where('date', '==', today)),
      (snap) => setTodayApproved(snap.size))
    const unsub4 = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'driver')),
      (snap) => setDrivers(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
    const unsub5 = onSnapshot(
      query(collection(db, 'cancellationRequests'), where('status', '==', 'pending')),
      (snap) => setCancellations(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
    const unsub6 = onSnapshot(
      query(collection(db, 'announcements'), where('active', '==', true)),
      (snap) => setAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
    return () => { unsub1(); unsub2(); unsub3(); unsub4(); unsub5(); unsub6() }
  }, [today])

  const tripsToday = shuttles.reduce((sum, s) => sum + (s.tripsToday ?? 0), 0)

  // Assign driver to shuttle
  const assignDriver = async (driver, newShuttleId) => {
    setAssigning(driver.id)
    try {
      const batch = writeBatch(db)
      if (driver.shuttleId) {
        batch.update(doc(db, 'shuttles', driver.shuttleId), { driverId: '', driverName: '' })
      }
      if (newShuttleId) {
        batch.update(doc(db, 'shuttles', newShuttleId), { driverId: driver.id, driverName: driver.name })
      }
      batch.update(doc(db, 'users', driver.id), { shuttleId: newShuttleId || null })
      await batch.commit()
      toast.success(`${driver.name} assigned ✓`)
    } catch {
      toast.error(`Failed to assign ${driver.name}. Please try again.`)
    } finally {
      setAssigning(null)
    }
  }

  // Confirm or dismiss a cancellation request
  const actOnCancellation = async (cr, action) => {
    setCancelActing(cr.id)
    try {
      const batch = writeBatch(db)
      batch.update(doc(db, 'cancellationRequests', cr.id), {
        status: action,
        reviewedAt: serverTimestamp(),
        reviewedBy: user.uid,
      })
      if (action === 'confirmed') {
        batch.update(doc(db, 'requests', cr.requestId), { status: 'cancelled', cancelledAt: serverTimestamp() })
        toast.success('Cancellation confirmed')
      } else {
        batch.update(doc(db, 'requests', cr.requestId), { status: 'approved' })
        toast.info('Cancellation dismissed')
      }
      await batch.commit()
    } catch {
      toast.error('Failed to process cancellation. Please try again.')
    } finally {
      setCancelActing(null)
    }
  }

  // Post announcement
  const postAnnouncement = async (e) => {
    e.preventDefault()
    if (!announcementForm.title.trim() || !announcementForm.message.trim()) return
    setPosting(true)
    try {
      await addDoc(collection(db, 'announcements'), {
        title: announcementForm.title.trim(),
        message: announcementForm.message.trim(),
        postedBy: profile.name,
        postedAt: serverTimestamp(),
        active: true,
      })
      setAnnouncementForm({ title: '', message: '' })
      setShowAnnForm(false)
      toast.success('Announcement posted ✓')
    } catch {
      toast.error('Failed to post announcement. Please try again.')
    } finally {
      setPosting(false)
    }
  }

  const removeAnnouncement = async (id) => {
    try {
      await updateDoc(doc(db, 'announcements', id), { active: false })
    } catch { /* announcement stays visible on failure */ }
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-6">Admin Dashboard</h1>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8" aria-busy={loading}>
          {loading ? (
            <><AdminStatSkeleton /><AdminStatSkeleton /><AdminStatSkeleton /></>
          ) : (
            <>
              <StatCard label="Pending Requests" value={pendingCount} color="text-warning" />
              <StatCard label="Approved Today" value={todayApproved} color="text-success" />
              <StatCard label="Trips Today" value={tripsToday} color="text-navy" />
            </>
          )}
        </div>

        {/* Cancellation Requests */}
        {cancellations.length > 0 && (
          <div className="mb-8">
            <h2 className="font-semibold text-navy mb-3 flex items-center gap-2">
              Cancellation Requests
              <span className="bg-error text-white text-xs px-2 py-0.5 rounded-full">{cancellations.length}</span>
            </h2>
            <div className="space-y-3">
              {cancellations.map((cr) => (
                <div key={cr.id} className="bg-white rounded-xl border-2 border-error/20 p-4">
                  <div className="mb-2">
                    <p className="font-medium text-navy text-sm">{cr.studentName}</p>
                    <p className="text-xs text-navy/50">{cr.pickupLocation} → {cr.destination} · {cr.date} at {cr.time}</p>
                  </div>
                  <p className="text-sm text-navy/70 italic mb-3">"{cr.reason}"</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => actOnCancellation(cr, 'confirmed')}
                      disabled={cancelActing === cr.id}
                      className="flex-1 text-xs bg-error text-white py-1.5 rounded-lg font-medium hover:bg-error/90 disabled:opacity-50"
                    >
                      Confirm Cancellation
                    </button>
                    <button
                      onClick={() => actOnCancellation(cr, 'dismissed')}
                      disabled={cancelActing === cr.id}
                      className="flex-1 text-xs border border-navy/20 text-navy/60 py-1.5 rounded-lg font-medium hover:border-navy/40 disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Announcements */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-navy">Announcements</h2>
            <button
              onClick={() => setShowAnnForm((v) => !v)}
              className="text-xs bg-navy text-white px-3 py-1.5 rounded-lg hover:bg-navy/90 transition-colors"
            >
              {showAnnForm ? 'Cancel' : '+ New Announcement'}
            </button>
          </div>

          {showAnnForm && (
            <form onSubmit={postAnnouncement} className="bg-white rounded-xl border border-navy/10 shadow-sm p-4 mb-3 space-y-3">
              <div>
                <label className="block text-xs font-medium text-navy mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={announcementForm.title}
                  onChange={(e) => setAnnouncementForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. No Service on Dec 25"
                  className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-navy mb-1">Message</label>
                <textarea
                  rows={2}
                  required
                  value={announcementForm.message}
                  onChange={(e) => setAnnouncementForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder="Details for students…"
                  className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold resize-none"
                />
              </div>
              <button
                type="submit"
                disabled={posting}
                className="w-full bg-navy text-white py-2 rounded-lg text-sm font-medium hover:bg-navy/90 disabled:opacity-50"
              >
                {posting ? 'Posting…' : 'Post to All Students'}
              </button>
            </form>
          )}

          {announcements.length === 0 ? (
            <p className="text-sm text-navy/40">No active announcements.</p>
          ) : (
            <div className="space-y-2">
              {announcements.map((a) => (
                <div key={a.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-4 flex items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-navy text-sm">{a.title}</p>
                    <p className="text-xs text-navy/60 mt-0.5">{a.message}</p>
                    <p className="text-xs text-navy/30 mt-1">Posted by {a.postedBy}</p>
                  </div>
                  <button
                    onClick={() => removeAnnouncement(a.id)}
                    className="shrink-0 text-xs text-error/60 hover:text-error transition-colors"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fleet Status */}
        <h2 className="font-semibold text-navy mb-3">Fleet Status</h2>
        <div className="grid gap-4 sm:grid-cols-2 mb-8" aria-busy={loading}>
          {loading ? (
            <><ShuttleCardSkeleton /><ShuttleCardSkeleton /></>
          ) : shuttles.map((s) => (
            <div key={s.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-display font-semibold text-navy">{s.name}</h3>
                <span className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${STATUS_COLORS[s.status] ?? 'bg-gray-100 text-gray-600'}`}>
                  {s.status}
                </span>
              </div>
              <p className="text-sm text-navy/60">Driver: {s.driverName || '—'}</p>
              <p className="text-sm text-navy/60">Trips today: {s.tripsToday ?? 0}</p>
            </div>
          ))}
        </div>

        {/* Driver Assignment */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-navy">Driver Assignment</h2>
          <span className="text-xs text-navy/40">{drivers.length} driver{drivers.length !== 1 ? 's' : ''}</span>
        </div>
        {loading ? (
          <div className="space-y-2" aria-busy="true" aria-label="Loading drivers…">
            <AdminDriverRowSkeleton />
            <AdminDriverRowSkeleton />
          </div>
        ) : drivers.length === 0 ? (
          <div className="text-center py-10 text-navy/40 bg-white rounded-xl border border-navy/10">
            No driver accounts found.
          </div>
        ) : (
          <div className="space-y-2">
            {drivers.map((driver) => (
              <div key={driver.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-navy text-sm">{driver.name}</p>
                  <p className="text-xs text-navy/40">{driver.email}</p>
                </div>
                <select
                  value={driver.shuttleId ?? ''}
                  disabled={assigning === driver.id}
                  onChange={(e) => assignDriver(driver, e.target.value)}
                  className="border border-navy/20 rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-gold disabled:opacity-50 bg-white"
                >
                  {SHUTTLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({ label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-navy/10 shadow-sm p-5 text-center">
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      <p className="text-xs text-navy/50 mt-1">{label}</p>
    </div>
  )
}
