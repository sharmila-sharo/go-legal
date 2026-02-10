import { useSearchParams, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { api } from '../../services/api'

export default function VerifyOtp() {
  const [sp] = useSearchParams()
  const role = (sp.get('role') as 'user' | 'lawyer') || 'user'
  const emailOrMobile = sp.get('emailOrMobile') || ''
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      const { data } = await api.post('/api/auth/verify-otp', { role, emailOrMobile, code })
      setMessage('Verified.')
      const next = data.next || '/login'
      navigate(next)
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Verification failed')
    }
  }

  async function fetchLatestOtp() {
    try {
      const { data } = await api.get('/api/auth/dev/otp', { params: { role, emailOrMobile } })
      setCode(data.code || '')
      setMessage(data.code ? `Fetched code: ${data.code}` : 'No OTP found')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Could not fetch OTP')
    }
  }

  async function resendOtp() {
    try {
      const { data } = await api.post('/api/auth/resend-otp', { role, emailOrMobile })
      setCode(data.code || '')
      setMessage(data.code ? `Resent code: ${data.code}` : 'OTP resent')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Could not resend OTP')
    }
  }

  return (
    <form className="max-w-md mx-auto space-y-3" onSubmit={submit}>
      <h1 className="text-2xl font-bold">Verify OTP</h1>
      <input className="border p-2 w-full" placeholder="Role" value={role} readOnly />
      <input className="border p-2 w-full" placeholder="Email or Mobile" value={emailOrMobile} readOnly />
      <input className="border p-2 w-full" placeholder="OTP Code" value={code} onChange={e => setCode(e.target.value)} />
      <div className="flex gap-2">
        <button type="button" className="border px-3 py-2" onClick={fetchLatestOtp}>Fetch Latest OTP</button>
        <button type="button" className="border px-3 py-2" onClick={resendOtp}>Resend OTP</button>
        <button className="bg-blue-600 text-white px-4 py-2">Verify</button>
      </div>
      {message && <p>{message}</p>}
    </form>
  )
}
