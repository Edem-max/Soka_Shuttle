import { useEffect, useState } from 'react'
import { collection, query, where, orderBy, onSnapshot, doc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'

const STATUS = {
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
  cancellation_pending: 'Cancellation Requested',
}

const SHUTTLE_NAMES = { 'shuttle-1': 'Shuttle One', 'shuttle-2': 'Shuttle Two' }

export default function MyRequests() {
  const { user, profile } = useAuth()
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)

  // Pending cancel state
  const [confirmId, setConfirmId]     = useState(null)
  const [cancelling, setCancelling]   = useState(null)
  const [cancelError, setCancelError] = useState('')

  // Approved cancellation request state
  const [cancelModal, setCancelModal]   = useState(null) // request object
  const [cancelReason, setCancelReason] = useState('')
  const [submitting, setSubmitting]     = useState(false)
  const [submitError, setSubmitError]   = useState('')

  useEffect(() => {
    const q = query(
      collection(db, 'requests'),
      where('studentId', '==', user.uid),
      orderBy('submittedAt', 'desc')
    )
    return onSnapshot(q, (snap) => {
      setRequests(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      setLoading(false)
    })
  }, [user.uid])

  // Cancel a pending request directly
  const cancelPending = async (id) => {
    setCancelling(id)
    setCancelError('')
    try {
      await updateDoc(doc(db, 'requests', id), {
        status: 'cancelled',
        cancelledAt: serverTimestamp(),
      })
      setConfirmId(null)
    } catch {
      setCancelError('Failed to cancel request. Please try again.')
    } finally {
      setCancelling(null)
    }
  }

  // Submit a cancellation request for an approved ride
  const submitCancellationRequest = async (e) => {
    e.preventDefault()
    if (!cancelReason.trim()) return
    setSubmitting(true)
    setSubmitError('')
    try {
      await addDoc(collection(db, 'cancellationRequests'), {
        requestId: cancelModal.id,
        studentId: user.uid,
        studentName: profile.name,
        reason: cancelReason.trim(),
        status: 'pending',
        submittedAt: serverTimestamp(),
        reviewedAt: null,
        reviewedBy: null,
        pickupLocation: cancelModal.pickupLocation,
        destination: cancelModal.destination,
        date: cancelModal.date,
        time: cancelModal.time,
      })
      // Flag the request so both student and admin can see it's under review
      await updateDoc(doc(db, 'requests', cancelModal.id), {
        status: 'cancellation_pending',
      })
      setCancelModal(null)
      setCancelReason('')
    } catch {
      setSubmitError('Failed to submit request. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-6">My Requests</h1>

        {cancelError && (
          <p className="text-sm text-error bg-red-50 border border-error/30 rounded-lg px-3 py-2 mb-4">
            {cancelError}
          </p>
        )}

        {loading ? (
          <div className="flex justify-center py-12">
            <div className="w-8 h-8 border-4 border-gold border-t-transparent rounded-full animate-spin" />
          </div>
        ) : requests.length === 0 ? (
          <div className="text-center py-16 text-navy/40">
            <p className="text-lg">No requests yet.</p>
            <p className="text-sm mt-1">Submit a special ride request to see it here.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <div key={r.id} className="bg-white rounded-xl border border-navy/10 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium text-navy text-sm">{r.pickupLocation} → {r.destination}</p>
                    <p className="text-xs text-navy/50 mt-0.5">
                      {r.date} at {r.time} · {r.passengers} passenger{r.passengers !== 1 ? 's' : ''}
                    </p>
                    {r.notes && <p className="text-xs text-navy/40 mt-1 italic">{r.notes}</p>}
                  </div>
                  <span className={`shrink-0 text-xs font-medium px-2 py-0.5 rounded-full border ${STATUS[r.status] ?? STATUS.pending}`}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </span>
                </div>

                {r.assignedShuttleId && (
                  <p className="text-xs text-navy/50 mt-2 border-t border-navy/10 pt-2">
                    Assigned: {SHUTTLE_NAMES[r.assignedShuttleId] ?? r.assignedShuttleId}
                  </p>
                )}

                {/* Cancel pending request */}
                {r.status === 'pending' && (
                  <div className="mt-3 border-t border-navy/10 pt-3">
                    {confirmId === r.id ? (
                      <div className="flex items-center gap-2">
                        <p className="text-xs text-navy/60 flex-1">Cancel this request?</p>
                        <button onClick={() => setConfirmId(null)} className="text-xs px-3 py-1 rounded-lg border border-navy/20 text-navy/60 hover:border-navy/40">
                          Keep it
                        </button>
                        <button
                          onClick={() => cancelPending(r.id)}
                          disabled={cancelling === r.id}
                          className="text-xs px-3 py-1 rounded-lg bg-error text-white hover:bg-error/90 disabled:opacity-50"
                        >
                          {cancelling === r.id ? 'Cancelling…' : 'Yes, cancel'}
                        </button>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmId(r.id)} className="text-xs text-error/70 hover:text-error transition-colors">
                        Cancel request
                      </button>
                    )}
                  </div>
                )}

                {/* Request cancellation for approved rides */}
                {r.status === 'approved' && (
                  <div className="mt-3 border-t border-navy/10 pt-3">
                    <button
                      onClick={() => { setCancelModal(r); setCancelReason(''); setSubmitError('') }}
                      className="text-xs text-error/70 hover:text-error transition-colors"
                    >
                      Request cancellation
                    </button>
                  </div>
                )}

                {/* Cancellation pending notice */}
                {r.status === 'cancellation_pending' && (
                  <p className="text-xs text-purple-500 mt-2 border-t border-navy/10 pt-2">
                    Cancellation request submitted — awaiting admin review.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Cancellation request modal */}
      {cancelModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50" onClick={() => setCancelModal(null)}>
          <div className="bg-white rounded-2xl shadow-xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-display text-xl font-bold text-navy">Request Cancellation</h2>
              <button onClick={() => setCancelModal(null)} className="text-navy/40 hover:text-navy text-2xl leading-none">×</button>
            </div>
            <p className="text-sm text-navy/60 mb-4">
              {cancelModal.pickupLocation} → {cancelModal.destination}<br />
              {cancelModal.date} at {cancelModal.time}
            </p>
            <form onSubmit={submitCancellationRequest} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-navy mb-1">Reason for cancellation</label>
                <textarea
                  rows={3}
                  required
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Please explain why you need to cancel…"
                  className="w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold resize-none"
                />
              </div>
              {submitError && (
                <p className="text-sm text-error bg-red-50 border border-error/30 rounded-lg px-3 py-2">
                  {submitError}
                </p>
              )}
              <p className="text-xs text-navy/40">An admin will review your request and confirm the cancellation.</p>
              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-error text-white py-2.5 rounded-lg font-medium hover:bg-error/90 disabled:opacity-50"
              >
                {submitting ? 'Submitting…' : 'Submit Cancellation Request'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
