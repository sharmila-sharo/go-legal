import { Routes, Route, Link } from 'react-router-dom'
import Login from './components/auth/Login'
import Register from './components/auth/Register'
import ForgotPassword from './components/auth/ForgotPassword'
import Dashboard from './components/user/Dashboard'
import LawyerSearch from './components/user/LawyerSearch'
import LawyerProfile from './components/user/LawyerProfile'
import FeeSummary from './components/user/FeeSummary'
import Home from './pages/Home'
import VerifyOtp from './components/auth/VerifyOtp'
import AdminLogin from './components/admin/AdminLogin'
import AdminDashboard from './pages/admin/AdminDashboard'
import Documents from './components/lawyer/Documents'
import ConsultationPage from './pages/Consultation'
import AvailabilitySettings from './components/lawyer/AvailabilitySettings'
import Navbar from './components/common/Navbar'
import Footer from './components/common/Footer'

export default function App() {
  return (
    <div className="min-h-screen bg-slate-800 text-white">
      <Navbar />
      <div className="p-4">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/verify-otp" element={<VerifyOtp />} />
          <Route path="/forgot" element={<ForgotPassword />} />
          <Route path="/search" element={<LawyerSearch />} />
          <Route path="/lawyer/:id" element={<LawyerProfile />} />
          <Route path="/lawyer/documents" element={<Documents />} />
          <Route path="/lawyer/settings/availability" element={<AvailabilitySettings />} />
          <Route path="/fee-summary" element={<FeeSummary />} />
          <Route path="/consultation/:id" element={<ConsultationPage />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/admin" element={<AdminDashboard />} />
        </Routes>
      </div>
      <Footer />
    </div>
  )
}
