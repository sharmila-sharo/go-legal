import { useState } from 'react'
import { api, setToken } from '../../services/api'
import { useAuth } from '../../contexts/AuthContext'
import { useNavigate, Link } from 'react-router-dom'

export default function Login() {
  const [role, setRole] = useState<'user' | 'lawyer'>('user')
  const [emailOrMobile, setId] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  const { setAuth } = useAuth()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const url = role === 'user' ? '/api/auth/login/user' : '/api/auth/login/lawyer'
      const { data } = await api.post(url, { emailOrMobile, password })
      localStorage.setItem('token', data.token)
      setToken(data.token)
      setAuth({ token: data.token })
      setMessage('Logged in')
      navigate('/dashboard')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Login failed')
    }
  }

  return (
    <form className="max-w-md mx-auto space-y-3" onSubmit={submit}>
      <h1 className="text-2xl font-bold">Login</h1>
      <select className="border p-2 w-full" value={role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as 'user' | 'lawyer')}>
        <option value="user">User</option>
        <option value="lawyer">Lawyer</option>
      </select>
      <input className="border p-2 w-full" placeholder="Email or Mobile" value={emailOrMobile} onChange={e => setId(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <button className="bg-blue-600 text-white px-4 py-2">Login</button>
      {message && <p>{message}</p>}
      <div className="flex items-center justify-between text-sm">
        <Link to="/register" className="text-yellow-400 hover:underline">Don't have an account? Sign Up</Link>
        <Link to="/admin/login" className="text-slate-300 hover:underline">Admin Sign In</Link>
      </div>
    </form>
  )
}
