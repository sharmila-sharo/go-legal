import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Link } from 'react-router-dom'

type Slot = { dayOfWeek: number; startTime: string; endTime: string; isActive?: boolean }

export default function AvailabilitySettings() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [day, setDay] = useState(1)
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('17:00')
  const [message, setMessage] = useState('')
  const [role, setRole] = useState<string | null>(null)

  useEffect(() => {
    try {
      const token = localStorage.getItem('token') || ''
      const [, payload] = token.split('.')
      if (!payload) return
      const data = JSON.parse(atob(payload))
      setRole(data.role || null)
    } catch {}
  }, [])

  function addSlot() {
    if (!start || !end) return
    setSlots(prev => [...prev, { dayOfWeek: day, startTime: start, endTime: end, isActive: true }])
  }
  function removeSlot(idx: number) {
    setSlots(prev => prev.filter((_, i) => i !== idx))
  }
  async function save() {
    try {
      if (role !== 'lawyer') {
        setMessage('Please log in as a lawyer')
        return
      }
      await api.put('/api/lawyers/availability', { slots })
      setMessage('Availability saved')
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Save failed')
    }
  }

  return (
    <div className="max-w-xl mx-auto space-y-3">
      <h1 className="text-2xl font-bold">Set Availability</h1>
      {role !== 'lawyer' && (
        <p className="text-yellow-300">You need to log in as a lawyer. <Link className="underline" to="/login">Go to Login</Link></p>
      )}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
        <select className="border p-2" value={day} onChange={e => setDay(Number(e.target.value))}>
          <option value={0}>Sunday</option>
          <option value={1}>Monday</option>
          <option value={2}>Tuesday</option>
          <option value={3}>Wednesday</option>
          <option value={4}>Thursday</option>
          <option value={5}>Friday</option>
          <option value={6}>Saturday</option>
        </select>
        <input className="border p-2" type="time" value={start} onChange={e => setStart(e.target.value)} />
        <input className="border p-2" type="time" value={end} onChange={e => setEnd(e.target.value)} />
        <button className="bg-blue-600 text-white px-4 py-2" onClick={addSlot}>Add</button>
      </div>
      <ul className="space-y-2">
        {slots.map((s, i) => (
          <li key={i} className="border p-2 flex items-center justify-between">
            <span>Day {s.dayOfWeek} • {s.startTime} - {s.endTime}</span>
            <button className="border px-3" onClick={() => removeSlot(i)}>Remove</button>
          </li>
        ))}
      </ul>
      <button className="bg-green-600 text-white px-4 py-2" onClick={save}>Save Availability</button>
      {message && <p>{message}</p>}
    </div>
  )
}
