import { Link, useLocation, useNavigate } from 'react-router-dom'
import { signOut } from 'firebase/auth'
import { auth } from '../../lib/firebase'
import { useAuth } from '../../context/AuthContext'

const studentLinks = [
  { to: '/student/home', label: 'Home' },
  { to: '/student/request', label: 'Request Ride' },
  { to: '/student/my-requests', label: 'My Requests' },
  { to: '/student/alerts', label: 'Alerts' },
]

const driverLinks = [
  { to: '/driver/schedule', label: 'Schedule' },
  { to: '/driver/specials', label: 'Special Requests' },
  { to: '/driver/alert', label: 'Send Alert' },
]

const adminLinks = [
  { to: '/admin/dashboard', label: 'Dashboard' },
  { to: '/admin/requests', label: 'Requests' },
]

const roleLinks = { student: studentLinks, driver: driverLinks, admin: adminLinks }

export default function NavBar() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const links = roleLinks[profile?.role] ?? []

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/login')
  }

  return (
    <nav className="bg-navy text-white shadow-md">
      <div className="max-w-5xl mx-auto px-4 flex items-center justify-between h-14">
        <span className="font-display font-semibold text-gold text-lg tracking-wide">
          Soka Shuttle
        </span>
        <div className="flex items-center gap-1">
          {links.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`px-3 py-1.5 rounded text-sm font-medium transition-colors ${
                location.pathname === to
                  ? 'bg-gold text-navy'
                  : 'text-white/80 hover:text-white hover:bg-white/10'
              }`}
            >
              {label}
            </Link>
          ))}
          <button
            onClick={handleLogout}
            className="ml-3 px-3 py-1.5 text-sm text-white/60 hover:text-white transition-colors"
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  )
}
