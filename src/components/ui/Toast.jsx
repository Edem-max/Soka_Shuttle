import { useEffect, useState, useCallback } from 'react'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react'

// ─── Per-type config ────────────────────────────────────────────────────────

const VARIANTS = {
  success: { Icon: CheckCircle2, accent: '#1e7f5e',           duration: 3500 },
  error:   { Icon: XCircle,      accent: '#c0392b',           duration: 5500 },
  warning: { Icon: AlertTriangle, accent: '#c8a84b',          duration: 5000 },
  info:    { Icon: Info,          accent: 'rgba(255,255,255,0.4)', duration: 4000 },
}

// ─── Single toast item ──────────────────────────────────────────────────────

function ToastItem({ id, type, message, onRemove }) {
  const [phase, setPhase] = useState('entering') // entering | visible | leaving
  const { Icon, accent, duration } = VARIANTS[type] ?? VARIANTS.info

  const dismiss = useCallback(() => {
    setPhase('leaving')
    setTimeout(() => onRemove(id), 260)
  }, [id, onRemove])

  useEffect(() => {
    // Tiny delay so the browser registers the initial opacity:0 before transitioning in
    const t1 = setTimeout(() => setPhase('visible'), 16)
    const t2 = setTimeout(dismiss, duration)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [dismiss, duration])

  const visible = phase === 'visible'

  return (
    <div
      role={type === 'error' ? 'alert' : 'status'}
      aria-live={type === 'error' ? 'assertive' : 'polite'}
      aria-atomic="true"
      style={{
        borderLeftColor: accent,
        opacity:   visible ? 1 : 0,
        transform: visible ? 'translateX(0) scale(1)' : 'translateX(14px) scale(0.97)',
        transition: 'opacity 0.24s ease, transform 0.24s ease',
      }}
      className="flex items-start gap-3 bg-[#0d1b2a] text-white rounded-xl border-l-4 shadow-2xl shadow-black/25 px-4 py-3.5 pointer-events-auto w-full"
    >
      <Icon
        size={17}
        className="shrink-0 mt-0.5"
        style={{ color: accent }}
        aria-hidden="true"
      />
      <p className="flex-1 text-sm font-medium leading-snug">{message}</p>
      <button
        onClick={dismiss}
        aria-label="Dismiss"
        className="shrink-0 text-white/40 hover:text-white/80 transition-colors -mr-0.5"
      >
        <X size={15} />
      </button>
    </div>
  )
}

// ─── Fixed container ────────────────────────────────────────────────────────

export function ToastContainer({ toasts, onRemove }) {
  if (toasts.length === 0) return null

  return (
    /*
     * Mobile  (< sm): bottom-centered, sits above the 64 px bottom nav.
     * Desktop (≥ sm): top-right corner.
     */
    <div
      aria-label="Notifications"
      className="
        fixed z-[9999] pointer-events-none flex flex-col gap-2
        bottom-[76px] left-4 right-4
        sm:bottom-auto sm:top-4 sm:right-4 sm:left-auto sm:w-[340px]
      "
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} {...t} onRemove={onRemove} />
      ))}
    </div>
  )
}
