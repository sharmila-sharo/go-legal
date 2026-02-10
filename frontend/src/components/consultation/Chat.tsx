import { useEffect, useState } from 'react'
import { useSocket } from '../../hooks/useSocket'
import { api } from '../../services/api'

export default function Chat({ consultationId, senderId, senderType }: { consultationId: string; senderId: string; senderType: string }) {
  const socketRef = useSocket()
  const [messages, setMessages] = useState<any[]>([])
  const [text, setText] = useState('')

  useEffect(() => {
    async function load() {
      const { data } = await api.get(`/api/consultations/${consultationId}/messages`)
      setMessages(data.messages || [])
    }
    load()
  }, [consultationId])

  useEffect(() => {
    const s = socketRef.current
    if (!s) return
    s.emit('join-consultation', consultationId)
    s.on('new-message', (m: any) => {
      if (m.consultationId === consultationId) setMessages(prev => [...prev, m])
    })
    return () => {
      s.off('new-message')
    }
  }, [socketRef.current, consultationId])

  function send() {
    const s = socketRef.current
    if (!s || !text.trim()) return
    s.emit('send-message', { consultationId, senderId, senderType, message: text })
    setText('')
  }

  return (
    <div className="border p-2 space-y-2">
      <div className="h-64 overflow-auto border p-2">
        {messages.map(m => (
          <div key={m.id} className="py-1">
            <strong>{m.senderType}:</strong> {m.message}
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input className="border p-2 flex-1" value={text} onChange={e => setText(e.target.value)} />
        <button className="bg-blue-600 text-white px-4" onClick={send}>Send</button>
      </div>
    </div>
  )
}
