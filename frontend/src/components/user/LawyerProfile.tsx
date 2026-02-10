import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { api } from '../../services/api'

export default function LawyerProfile() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [lawyer, setLawyer] = useState<any>(null)
  const [availability, setAvailability] = useState<any[]>([])
  const [mode, setMode] = useState<'CHAT' | 'AUDIO' | 'VIDEO'>('CHAT')
  const [scheduledAt, setScheduledAt] = useState('')
  const [duration, setDuration] = useState(30)
  const [fee, setFee] = useState<{ lawyerFee: number; platformFee: number; total: number } | null>(null)
  const [consultationId, setConsultationId] = useState<string | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    async function load() {
      if (!id) return
      const l = await api.get(`/api/lawyers/${id}`)
      setLawyer(l.data.lawyer)
      const av = await api.get(`/api/lawyers/${id}/availability`)
      setAvailability(av.data.availability || [])
    }
    load()
  }, [id])

  async function book() {
    try {
      if (!scheduledAt) {
        setMessage('Please select date and time')
        return
      }
      const { data } = await api.post('/api/consultations/book', { lawyerId: id, mode, scheduledAt, duration })
      setFee(data.feeBreakdown)
      setConsultationId(data.consultationId)
      setMessage('Slot locked. Proceed to payment.')
      const next = data.nextRoute || '/fee-summary'
      localStorage.setItem('feeSummary', JSON.stringify({ consultationId: data.consultationId, feeBreakdown: data.feeBreakdown }))
      navigate(next)
    } catch (err: any) {
      const msg = err?.response?.data?.error || 'Booking failed'
      setMessage(msg)
    }
  }

  async function createRoom() {
    if (!consultationId) return
    try {
      await api.post(`/api/consultations/${consultationId}/create-room`)
      setMessage('Room prepared')
    } catch {
      setMessage('Failed to create room')
    }
  }

  async function pay() {
    if (!consultationId) return
    try {
      const { data } = await api.post('/api/payments/create-order', { consultationId })
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = () => {
        const opts: any = {
          key: data.keyId,
          amount: data.amount,
          currency: 'INR',
          name: 'Go Legal',
          description: 'Consultation Payment',
          order_id: data.orderId,
          handler: async (response: any) => {
            await api.post('/api/payments/verify', {
              consultationId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              method: 'Razorpay'
            })
            setMessage('Payment successful')
          }
        }
        const rzp = new (window as any).Razorpay(opts)
        rzp.open()
      }
      document.body.appendChild(script)
    } catch {
      setMessage('Payment failed')
    }
  }

  return (
    <div className="space-y-4">
      {lawyer && (
        <>
          <h1 className="text-2xl font-bold">{lawyer.fullName}</h1>
          <div>{lawyer.city} • {lawyer.experience} yrs • ⭐ {lawyer.rating}</div>
          <div>Chat ₹{lawyer.chatFee} • Audio ₹{lawyer.audioFee} • Video ₹{lawyer.videoFee}</div>
          <div className="space-y-2">
            <select className="border p-2" value={mode} onChange={e => setMode(e.target.value as any)}>
              <option value="CHAT">Chat</option>
              <option value="AUDIO">Audio</option>
              <option value="VIDEO">Video</option>
            </select>
            <input className="border p-2" type="datetime-local" value={scheduledAt} onChange={e => setScheduledAt(e.target.value)} />
            <input className="border p-2" type="number" value={duration} onChange={e => setDuration(Number(e.target.value))} />
            <button className="bg-blue-600 text-white px-4 py-2" onClick={book}>Book</button>
            {fee && (
              <div className="border p-2">
                <div>Lawyer fee: ₹{fee.lawyerFee}</div>
                <div>Platform fee: ₹{fee.platformFee}</div>
                <div>Total: ₹{fee.total}</div>
                <button className="bg-green-600 text-white px-4 py-2" onClick={createRoom}>Prepare Room</button>
                <button className="bg-purple-600 text-white px-4 py-2 ml-2" onClick={pay}>Proceed to Payment</button>
              </div>
            )}
          </div>
          <div>
            <h2 className="font-semibold">Availability</h2>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {availability.map(s => (
                <li key={s.id} className="border p-2">{s.dayOfWeek}: {s.startTime} - {s.endTime}</li>
              ))}
            </ul>
          </div>
        </>
      )}
      {message && <p>{message}</p>}
    </div>
  )
}
