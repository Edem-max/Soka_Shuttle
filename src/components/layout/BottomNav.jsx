import { Link, useLocation } from 'react-router-dom'
import { Home, PlusCircle, ClipboardList, Bell, Calendar, Star, AlertTriangle, LayoutDashboard } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'

const studentTabs = [
  { to: '/student/home',        label: 'Home',       icon: Home },
  { to: '/student/request',     label: 'Request',    icon: PlusCircle },
  { to: '/student/my-requests', label: 'My Rides',   icon: ClipboardList },
  { to: '/student/alerts',      label: 'Alerts',     icon: Bell },
]

const driverTabs = [
  { to: '/driver/schedule', label: 'Schedule', icon: Calendar },
  { to: '/driver/specials', label: 'Specials',  icon: Star },
  { to: '/driver/alert',    label: 'Send Alert', icon: AlertTriangle },
]

const adminTabs = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/requests',  label: 'Requests',  icon: ClipboardList },
]

const roleTabs = { student: studentTabs, driver: driverTabs, admin: adminTabs }

export default function BottomNav() {
  const { profile } = useAuth()
  const location = useLocation()
  const tabs = roleTabs[profile?.role] ?? []

  if (!profile?.role) return null

  return (
    <nav className="sm:hidden fixed bottom-0 inset-x-0 z-50 bg-[#0d1b2a] border-t border-white/10 safe-area-pb">
      <div className="flex">
        {tabs.map(({ to, label, icon: Icon }) => {
          const active = location.pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
                active ? 'text-[#c8a84b]' : 'text-white/50 hover:text-white/80'
              }`}
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.2 : 1.8}
                className={active ? 'text-[#c8a84b]' : ''}
              />
              <span>{label}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
