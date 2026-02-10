import { useEffect, useState } from 'react'
import { api } from '../../services/api'

export default function AdminDashboard() {
  const [pending, setPending] = useState<any[]>([])
  const [message, setMessage] = useState('')
  async function load() {
    try {
      const { data } = await api.get('/api/admin/lawyers/pending')
      setPending(data.lawyers || [])
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Failed to load')
    }
  }
  useEffect(() => { load() }, [])
  async function approve(id: string) {
    try {
      await api.put(`/api/admin/lawyers/${id}/approve`)
      setMessage('Approved')
      load()
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Approve failed')
    }
  }
  async function reject(id: string) {
    try {
      await api.put(`/api/admin/lawyers/${id}/reject`)
      setMessage('Rejected')
      load()
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Reject failed')
    }
  }
  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <h2 className="text-xl font-semibold">Pending Lawyers</h2>
      <ul className="space-y-2">
        {pending.map(l => (
          <li key={l.id} className="border p-3 rounded flex items-center justify-between">
            <div>
              <div className="font-semibold">{l.fullName}</div>
              <div>{l.email} • {l.mobile} • {l.city}</div>
              <div>Bar: {l.barCouncilNumber}</div>
            </div>
            <div className="flex gap-2">
              <button className="bg-green-600 text-white px-3 py-1" onClick={() => approve(l.id)}>Approve</button>
              <button className="bg-red-600 text-white px-3 py-1" onClick={() => reject(l.id)}>Reject</button>
            </div>
          </li>
        ))}
      </ul>
      {message && <p>{message}</p>}
    </div>
  )
}
