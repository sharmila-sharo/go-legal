import { useState } from 'react'
import { api, setToken } from '../../services/api'
import { useNavigate } from 'react-router-dom'

export default function AdminLogin() {
  const [usernameOrEmail, setId] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const { data } = await api.post('/api/auth/admin/login', { usernameOrEmail, password })
      localStorage.setItem('token', data.token)
      setToken(data.token)
      setMessage('Logged in')
      navigate('/admin')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Login failed')
    }
  }
  return (
    <form className="max-w-md mx-auto space-y-3" onSubmit={submit}>
      <h1 className="text-2xl font-bold">Admin Login</h1>
      <input className="border p-2 w-full" placeholder="Username or Email" value={usernameOrEmail} onChange={e => setId(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <button className="bg-blue-600 text-white px-4 py-2">Login</button>
      {message && <p>{message}</p>}
    </form>
  )
}
