import { useEffect, useState } from 'react'
import { api, setToken } from '../../services/api'
import { Link } from 'react-router-dom'

export default function Dashboard() {
  const [consultations, setConsultations] = useState<any[]>([])
  const [notifications, setNotifications] = useState<any[]>([])
  useEffect(() => {
    async function load() {
      const token = localStorage.getItem('token')
      if (token) {
        setToken(token)
        try {
          const { data } = await api.get('/api/users/consultations')
          setConsultations(data.consultations || [])
        } catch {}
        try {
          const { data } = await api.get('/api/notifications')
          setNotifications(data.notifications || [])
        } catch {}
      }
    }
    load()
  }, [])
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <section>
        <h2 className="text-xl font-semibold">Upcoming Consultations</h2>
        <ul className="space-y-2">
          {consultations.map(c => (
            <li key={c.id} className="p-2 border rounded">
              {c.mode} with {c.lawyerId} at {new Date(c.scheduledAt).toLocaleString()}
              {c.status === 'SCHEDULED' && (
                <Link className="ml-3 text-yellow-400 underline" to={`/consultation/${c.id}`}>Join</Link>
              )}
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h2 className="text-xl font-semibold">Notifications</h2>
        <ul className="space-y-2">
          {notifications.map(n => (
            <li key={n.id} className="p-2 border rounded">
              <strong>{n.title}</strong>: {n.body}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
