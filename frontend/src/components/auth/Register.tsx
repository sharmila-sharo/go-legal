import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../../services/api'

export default function Register() {
  const [role, setRole] = useState<'user' | 'lawyer'>('user')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [barCouncilNumber, setBar] = useState('')
  const [city, setCity] = useState('')
  const [experience, setExp] = useState(0)
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    try {
      if (role === 'user') {
        const payload = { fullName, email, mobile, password, confirmPassword }
        localStorage.setItem('register:user', JSON.stringify(payload))
        const { data } = await api.post('/api/auth/register/user', payload)
        setMessage(data.code ? `OTP sent. Code: ${data.code}` : (data.message || 'Registered'))
        const emailOrMobile = email || mobile
        navigate(`/verify-otp?role=user&emailOrMobile=${encodeURIComponent(emailOrMobile)}`)
      } else {
        const payload = { fullName, email, mobile, password, confirmPassword, barCouncilNumber, city, experience }
        localStorage.setItem('register:lawyer', JSON.stringify(payload))
        const { data } = await api.post('/api/auth/register/lawyer', payload)
        setMessage(data.code ? `OTP sent. Code: ${data.code}` : (data.message || 'Registered'))
        const emailOrMobile = email || mobile
        navigate(`/verify-otp?role=lawyer&emailOrMobile=${encodeURIComponent(emailOrMobile)}`)
      }
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Registration failed'
      setMessage(msg)
    }
  }

  return (
    <form className="max-w-md mx-auto space-y-3" onSubmit={submit}>
      <h1 className="text-2xl font-bold">Register</h1>
      <select className="border p-2 w-full" value={role} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setRole(e.target.value as 'user' | 'lawyer')}>
        <option value="user">User</option>
        <option value="lawyer">Lawyer</option>
      </select>
      <input className="border p-2 w-full" placeholder="Full name" value={fullName} onChange={e => setFullName(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Mobile" value={mobile} onChange={e => setMobile(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Password" type="password" value={password} onChange={e => setPassword(e.target.value)} />
      <input className="border p-2 w-full" placeholder="Confirm Password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
      {role === 'lawyer' && (
        <>
          <input className="border p-2 w-full" placeholder="Bar Council Number" value={barCouncilNumber} onChange={e => setBar(e.target.value)} />
          <input className="border p-2 w-full" placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
          <input className="border p-2 w-full" placeholder="Experience (years)" type="number" value={experience} onChange={e => setExp(Number(e.target.value))} />
        </>
      )}
      <button className="bg-blue-600 text-white px-4 py-2">Register</button>
      {message && <p>{message}</p>}
    </form>
  )
}
