import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api } from '../services/api'
import Chat from '../components/consultation/Chat'
import VideoCall from '../components/consultation/VideoCall'

function decodeRoleAndId(): { role?: 'user' | 'lawyer'; id?: string } {
  try {
    const token = localStorage.getItem('token') || ''
    const [, payload] = token.split('.')
    if (!payload) return {}
    const data = JSON.parse(atob(payload))
    return { role: data.role, id: data.id }
  } catch {
    return {}
  }
}

export default function ConsultationPage() {
  const { id } = useParams()
  const [roomUrl, setRoomUrl] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const { role, id: senderId } = decodeRoleAndId()

  useEffect(() => {
    async function start() {
      if (!id) return
      try {
        await api.post(`/api/consultations/${id}/join`)
        const { data } = await api.post(`/api/consultations/${id}/create-room`)
        setRoomUrl(data.room?.url || data.room?.url_short || null)
        setMessage('Session started')
      } catch (err: any) {
        setMessage(err?.response?.data?.error || 'Could not start session')
      }
    }
    start()
  }, [id])

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Consultation</h1>
      {roomUrl ? <VideoCall roomUrl={roomUrl} /> : <p>Preparing room...</p>}
      {id && senderId && role && (
        <Chat consultationId={id} senderId={senderId} senderType={role} />
      )}
      {message && <p>{message}</p>}
    </div>
  )
}
