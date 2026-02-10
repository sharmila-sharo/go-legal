import { useState } from 'react'
import { api } from '../../services/api'

export default function ForgotPassword() {
  const [role, setRole] = useState<'user' | 'lawyer'>('user')
  const [emailOrMobile, setId] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [message, setMessage] = useState('')

  async function sendOtp() {
    try {
      const { data } = await api.post('/api/auth/forgot-password', { role, emailOrMobile })
      setMessage(data.code ? `OTP sent. Code: ${data.code}` : 'OTP sent')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Failed to send OTP')
    }
  }

  async function reset() {
    try {
      await api.post('/api/auth/reset-password', { role, emailOrMobile, code, newPassword })
      setMessage('Password updated')
    } catch {
      setMessage('Reset failed')
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-3">
      <h1 className="text-2xl font-bold">Forgot Password</h1>
      <select className="border p-2 w-full" value={role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as 'user' | 'lawyer')}>
        <option value="user">User</option>
        <option value="lawyer">Lawyer</option>
      </select>
      <input className="border p-2 w-full" placeholder="Email or Mobile" value={emailOrMobile} onChange={e => setId(e.target.value)} />
      <button className="bg-blue-600 text-white px-4 py-2" onClick={sendOtp}>Send OTP</button>
      <input className="border p-2 w-full" placeholder="OTP code" value={code} onChange={e => setCode(e.target.value)} />
      <input className="border p-2 w-full" placeholder="New Password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} />
      <button className="bg-green-600 text-white px-4 py-2" onClick={reset}>Reset Password</button>
      {message && <p>{message}</p>}
    </div>
  )
}
