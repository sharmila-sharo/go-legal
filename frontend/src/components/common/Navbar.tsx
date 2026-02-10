import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { setToken } from '../../services/api'

export default function Navbar() {
  const { auth } = useAuth()
  const { setAuth } = useAuth()
  const navigate = useNavigate()
  function logout() {
    localStorage.removeItem('token')
    setToken(undefined)
    setAuth({})
    navigate('/')
  }
  return (
    <header className="bg-slate-900 text-white">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="font-bold text-xl">Go Legal</Link>
        <nav className="flex items-center gap-6">
          <Link to="/" className="hover:underline">Home</Link>
          <button
            className="hover:underline"
            onClick={() => {
              if (auth.token) navigate('/search')
              else navigate('/login')
            }}
          >
            Find a Lawyer
          </button>
          {auth.role === 'lawyer' ? (
            <div className="relative group">
              <button className="hover:underline">Settings</button>
              <div className="absolute hidden group-hover:block bg-slate-800 border border-slate-700 rounded mt-2 w-48">
                <Link to="/lawyer/settings/availability" className="block px-3 py-2 hover:bg-slate-700">Availability</Link>
                <Link to="/lawyer/documents" className="block px-3 py-2 hover:bg-slate-700">Documents</Link>
              </div>
            </div>
          ) : null}
          {!auth.token && (
            <>
              <Link to="/register" className="bg-yellow-500 text-black px-4 py-2 rounded">Get Started</Link>
            </>
          )}
          {auth.token && (
            <Link to="/dashboard" className="flex items-center gap-2">
              <span className="text-sm text-slate-300">Dashboard</span>
              <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-slate-700 text-xs">
                {auth.role === 'lawyer' ? 'LW' : auth.role === 'admin' ? 'AD' : 'US'}
              </span>
            </Link>
          )}
          {auth.token && (
            <button onClick={logout} className="border border-slate-500 px-3 py-1 rounded hover:bg-slate-800">
              Logout
            </button>
          )}
        </nav>
      </div>
    </header>
  )
}
