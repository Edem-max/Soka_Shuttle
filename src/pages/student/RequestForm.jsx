import { useState } from 'react'
import { collection, addDoc, serverTimestamp } from 'firebase/firestore'
import { db } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'
import NavBar from '../../components/layout/NavBar'

function getMinDate() {
  const d = new Date()
  d.setDate(d.getDate() + 2)
  return d.toISOString().split('T')[0]
}

function isValidTime(dateStr, timeStr) {
  const date = new Date(`${dateStr}T${timeStr}`)
  const day = date.getDay()
  const hour = date.getHours()
  const min = date.getMinutes()
  const totalMins = hour * 60 + min
  if (day === 0 || day === 6) {
    return totalMins >= 9 * 60 && totalMins <= 20 * 60
  }
  return totalMins >= 8 * 60 && totalMins <= 22 * 60
}

export default function RequestForm() {
  const { user, profile } = useAuth()
  const [form, setForm] = useState({
    pickupLocation: '',
    destination: '',
    date: '',
    time: '',
    passengers: 1,
    notes: '',
  })
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [loading, setLoading] = useState(false)

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (form.date < getMinDate()) {
      setError('Requests must be submitted at least 48 hours in advance.')
      return
    }
    if (!isValidTime(form.date, form.time)) {
      const d = new Date(`${form.date}T00:00`)
      const isWeekend = d.getDay() === 0 || d.getDay() === 6
      setError(`Requested time must be within operating hours: ${isWeekend ? '9:00 AM – 8:00 PM' : '8:00 AM – 10:00 PM'}.`)
      return
    }

    setLoading(true)
    try {
      await addDoc(collection(db, 'requests'), {
        studentId: user.uid,
        studentName: profile.name,
        pickupLocation: form.pickupLocation,
        destination: form.destination,
        date: form.date,
        time: form.time,
        passengers: Number(form.passengers),
        notes: form.notes,
        status: 'pending',
        assignedShuttleId: null,
        submittedAt: serverTimestamp(),
        reviewedAt: null,
        reviewedBy: null,
      })
      setSuccess(true)
      setForm({ pickupLocation: '', destination: '', date: '', time: '', passengers: 1, notes: '' })
    } catch {
      setError('Failed to submit request. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      <NavBar />
      <main className="max-w-lg mx-auto px-4 py-8">
        <h1 className="font-display text-3xl font-bold text-navy mb-1">Request a Ride</h1>
        <p className="text-sm text-navy/60 mb-6">
          Destinations must be within 5 miles of campus · Requests require 48+ hours advance notice
        </p>

        {success && (
          <div className="mb-4 bg-green-50 border border-success/30 text-success rounded-lg px-4 py-3 text-sm">
            Request submitted! An admin will review it shortly.
            <button className="ml-2 underline" onClick={() => setSuccess(false)}>Submit another</button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-sm border border-navy/10 p-6 space-y-4">
          <Field label="Pickup Location" required>
            <input
              type="text"
              required
              value={form.pickupLocation}
              onChange={set('pickupLocation')}
              placeholder="e.g. Soka University Main Gate"
              className={inputCls}
            />
          </Field>

          <Field label="Destination" required>
            <input
              type="text"
              required
              value={form.destination}
              onChange={set('destination')}
              placeholder="Must be within 5 miles of campus"
              className={inputCls}
            />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Date" required>
              <input
                type="date"
                required
                min={getMinDate()}
                value={form.date}
                onChange={set('date')}
                className={inputCls}
              />
            </Field>
            <Field label="Time" required>
              <input
                type="time"
                required
                value={form.time}
                onChange={set('time')}
                className={inputCls}
              />
            </Field>
          </div>

          <Field label="Number of Passengers" required>
            <input
              type="number"
              required
              min={1}
              max={10}
              value={form.passengers}
              onChange={set('passengers')}
              className={inputCls}
            />
          </Field>

          <Field label="Notes (optional)">
            <textarea
              rows={3}
              value={form.notes}
              onChange={set('notes')}
              placeholder="Any additional details…"
              className={inputCls + ' resize-none'}
            />
          </Field>

          {error && (
            <p className="text-sm text-error bg-red-50 border border-error/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-navy text-white py-2.5 rounded-lg font-medium hover:bg-navy/90 transition-colors disabled:opacity-50"
          >
            {loading ? 'Submitting…' : 'Submit Request'}
          </button>
        </form>
      </main>
    </div>
  )
}

function Field({ label, required, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-navy mb-1">
        {label}{required && <span className="text-error ml-0.5">*</span>}
      </label>
      {children}
    </div>
  )
}

const inputCls = 'w-full border border-navy/20 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gold'
