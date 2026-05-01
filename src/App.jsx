import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import ProtectedRoute from './components/layout/ProtectedRoute'
import BottomNav from './components/layout/BottomNav'

import Login from './pages/Login'
import StudentHome from './pages/student/StudentHome'
import RequestForm from './pages/student/RequestForm'
import MyRequests from './pages/student/MyRequests'
import AlertFeed from './pages/student/AlertFeed'
import DriverSchedule from './pages/driver/DriverSchedule'
import DriverSpecials from './pages/driver/DriverSpecials'
import DriverAlert from './pages/driver/DriverAlert'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminRequests from './pages/admin/AdminRequests'
import Landing from './pages/Landing'

export default function App() {
  return (
    <ToastProvider>
    <AuthProvider>
      <BrowserRouter>
        <div className="pb-16 sm:pb-0">
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />

          <Route path="/student/home" element={<ProtectedRoute allowedRoles={['student']}><StudentHome /></ProtectedRoute>} />
          <Route path="/student/request" element={<ProtectedRoute allowedRoles={['student']}><RequestForm /></ProtectedRoute>} />
          <Route path="/student/my-requests" element={<ProtectedRoute allowedRoles={['student']}><MyRequests /></ProtectedRoute>} />
          <Route path="/student/alerts" element={<ProtectedRoute allowedRoles={['student']}><AlertFeed /></ProtectedRoute>} />

          <Route path="/driver/schedule" element={<ProtectedRoute allowedRoles={['driver']}><DriverSchedule /></ProtectedRoute>} />
          <Route path="/driver/specials" element={<ProtectedRoute allowedRoles={['driver']}><DriverSpecials /></ProtectedRoute>} />
          <Route path="/driver/alert" element={<ProtectedRoute allowedRoles={['driver']}><DriverAlert /></ProtectedRoute>} />

          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
          <Route path="/admin/requests" element={<ProtectedRoute allowedRoles={['admin']}><AdminRequests /></ProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </div>
        <BottomNav />
      </BrowserRouter>
    </AuthProvider>
    </ToastProvider>
  )
}
