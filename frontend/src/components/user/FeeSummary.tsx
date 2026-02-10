import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { useNavigate } from 'react-router-dom'

export default function FeeSummary() {
  const [fee, setFee] = useState<{ lawyerFee: number; platformFee: number; total: number } | null>(null)
  const [consultationId, setConsultationId] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    try {
      const raw = localStorage.getItem('feeSummary')
      if (!raw) return
      const parsed = JSON.parse(raw)
      setConsultationId(parsed.consultationId)
      setFee(parsed.feeBreakdown)
    } catch {}
  }, [])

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
            localStorage.removeItem('feeSummary')
            navigate('/dashboard')
          }
        }
        const rzp = new (window as any).Razorpay(opts)
        rzp.open()
      }
      document.body.appendChild(script)
    } catch (err: any) {
      setMessage(err?.response?.data?.error || 'Payment failed')
    }
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <h1 className="text-2xl font-bold">Fee Summary</h1>
      {fee ? (
        <div className="border p-3 rounded">
          <div>Lawyer fee: ₹{fee.lawyerFee}</div>
          <div>Platform fee: ₹{fee.platformFee}</div>
          <div className="font-semibold">Total: ₹{fee.total}</div>
          <button className="bg-purple-600 text-white px-4 py-2 mt-3" onClick={pay}>Proceed to Payment</button>
        </div>
      ) : (
        <p>No fee details found.</p>
      )}
      {message && <p>{message}</p>}
    </div>
  )
}
