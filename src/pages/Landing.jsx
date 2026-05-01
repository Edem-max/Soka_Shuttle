import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ROLE_REDIRECTS = {
  student: '/student/home',
  driver: '/driver/schedule',
  admin: '/admin/dashboard',
}

function ShuttleIllustration() {
  return (
    <svg viewBox="0 0 240 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      {/* Ground shadow */}
      <ellipse cx="118" cy="132" rx="100" ry="7" fill="black" opacity="0.25" />

      {/* Body */}
      <rect x="18" y="32" width="172" height="72" rx="12" fill="#1e3a56" />

      {/* Front cab — slightly darker, angled top */}
      <path d="M158 32 L190 44 L190 104 L158 104 Z" fill="#162d45" />
      <path d="M158 32 L190 44" stroke="#c8a84b" strokeWidth="1" opacity="0.4" />

      {/* Gold roof stripe */}
      <rect x="18" y="32" width="140" height="6" rx="6 6 0 0" fill="#c8a84b" opacity="0.35" />

      {/* Passenger windows */}
      <rect x="28" y="42" width="32" height="26" rx="5" fill="#c8a84b" opacity="0.12" stroke="#c8a84b" strokeWidth="1.2" />
      <rect x="70" y="42" width="32" height="26" rx="5" fill="#c8a84b" opacity="0.12" stroke="#c8a84b" strokeWidth="1.2" />
      <rect x="112" y="42" width="32" height="26" rx="5" fill="#c8a84b" opacity="0.12" stroke="#c8a84b" strokeWidth="1.2" />

      {/* Windshield */}
      <rect x="162" y="48" width="24" height="22" rx="4" fill="#c8a84b" opacity="0.18" stroke="#c8a84b" strokeWidth="1.2" />

      {/* Gold bottom stripe */}
      <rect x="18" y="96" width="140" height="6" rx="0 0 6 6" fill="#c8a84b" opacity="0.25" />

      {/* Headlight */}
      <rect x="188" y="52" width="8" height="12" rx="3" fill="#c8a84b" />
      <rect x="193" y="53" width="6" height="10" rx="2" fill="#fde68a" opacity="0.7" />

      {/* Tail light */}
      <rect x="188" y="76" width="8" height="10" rx="3" fill="#c0392b" opacity="0.9" />

      {/* Door seam on back */}
      <line x1="22" y1="44" x2="22" y2="103" stroke="#c8a84b" strokeWidth="1.5" strokeDasharray="3 3" opacity="0.3" />

      {/* SOKA lettering on side */}
      <text x="44" y="88" fontFamily="Georgia, serif" fontSize="10" fontWeight="700"
            fill="#c8a84b" opacity="0.55" letterSpacing="4">SOKA</text>

      {/* Wheels */}
      <circle cx="58"  cy="106" r="16" fill="#0a1520" stroke="#c8a84b" strokeWidth="2" />
      <circle cx="58"  cy="106" r="8"  fill="#1e3a56" stroke="#c8a84b" strokeWidth="1" />
      <circle cx="58"  cy="106" r="2.5" fill="#c8a84b" />
      {/* Wheel spokes */}
      <line x1="58" y1="98" x2="58" y2="114" stroke="#c8a84b" strokeWidth="1" opacity="0.4" />
      <line x1="50" y1="106" x2="66" y2="106" stroke="#c8a84b" strokeWidth="1" opacity="0.4" />

      <circle cx="162" cy="106" r="16" fill="#0a1520" stroke="#c8a84b" strokeWidth="2" />
      <circle cx="162" cy="106" r="8"  fill="#1e3a56" stroke="#c8a84b" strokeWidth="1" />
      <circle cx="162" cy="106" r="2.5" fill="#c8a84b" />
      <line x1="162" y1="98" x2="162" y2="114" stroke="#c8a84b" strokeWidth="1" opacity="0.4" />
      <line x1="154" y1="106" x2="170" y2="106" stroke="#c8a84b" strokeWidth="1" opacity="0.4" />
    </svg>
  )
}

const FEATURES = [
  { icon: '🚌', label: 'Request Rides' },
  { icon: '📍', label: 'Live Status' },
  { icon: '🔔', label: 'Instant Alerts' },
]

export default function Landing() {
  const { profile, loading } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    if (!loading && profile?.role) {
      navigate(ROLE_REDIRECTS[profile.role], { replace: true })
    }
  }, [profile, loading, navigate])

  if (loading) return null

  return (
    <div className="min-h-screen bg-[#0d1b2a] flex flex-col items-center justify-between px-6 py-10 overflow-hidden relative select-none">

      {/* Radial glow behind bus */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full pointer-events-none"
        style={{ background: 'radial-gradient(circle, rgba(200,168,75,0.07) 0%, transparent 70%)' }}
      />

      {/* Decorative route dots */}
      <div className="absolute bottom-32 left-0 right-0 flex justify-center gap-3 pointer-events-none opacity-20">
        {Array.from({ length: 9 }).map((_, i) => (
          <span key={i} className="w-1.5 h-1.5 rounded-full bg-[#c8a84b]" />
        ))}
      </div>

      {/* Top badge */}
      <div className="animate-fade-up relative z-10 flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-1.5">
        <span className="w-2 h-2 rounded-full bg-[#c8a84b] animate-pulse" />
        <span className="text-white/60 text-xs font-medium tracking-wide">Soka University of America</span>
      </div>

      {/* Hero */}
      <div className="relative z-10 flex flex-col items-center text-center gap-8 flex-1 justify-center w-full max-w-md py-6">

        {/* Bus with float animation */}
        <div className="animate-float w-full max-w-[300px] sm:max-w-sm drop-shadow-2xl">
          <ShuttleIllustration />
        </div>

        {/* Wordmark + tagline */}
        <div className="animate-fade-up-2 space-y-3">
          <h1 className="font-display text-5xl sm:text-6xl font-bold text-[#c8a84b] tracking-tight leading-none">
            Soka Shuttle
          </h1>
          <p className="text-white text-lg sm:text-xl font-light tracking-wide">
            Your campus ride, right on time.
          </p>
          <p className="text-white/45 text-sm leading-relaxed max-w-xs mx-auto">
            Request rides, check live shuttle status, and get real-time alerts — all in one place.
          </p>
        </div>

        {/* Feature pills */}
        <div className="animate-fade-up-3 flex flex-wrap justify-center gap-2">
          {FEATURES.map(({ icon, label }) => (
            <span
              key={label}
              className="flex items-center gap-1.5 bg-white/5 border border-white/10 text-white/60 text-xs font-medium px-3 py-1.5 rounded-full"
            >
              <span>{icon}</span>
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* CTA */}
      <div className="animate-fade-up-4 relative z-10 w-full max-w-sm space-y-3">
        <button
          onClick={() => navigate('/login')}
          className="w-full font-semibold py-4 rounded-2xl text-base tracking-wide transition-all active:scale-95"
          style={{
            background: 'linear-gradient(135deg, #c8a84b 0%, #d4b45e 50%, #c8a84b 100%)',
            color: '#0d1b2a',
            boxShadow: '0 8px 32px rgba(200,168,75,0.25)',
          }}
        >
          Get Started →
        </button>
        <p className="text-center text-white/25 text-xs">
          Aliso Viejo, CA · @soka.edu accounts only
        </p>
      </div>
    </div>
  )
}
