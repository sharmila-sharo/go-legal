import { useEffect, useState } from 'react'
import { api } from '../../services/api'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'

export default function LawyerSearch() {
  const [sp] = useSearchParams()
  const navigate = useNavigate()
  const { auth } = useAuth()
  const [q, setQ] = useState('')
  const [specialization, setSpec] = useState('')
  const [city, setCity] = useState('')
  const [minExperience, setMinExp] = useState<number | undefined>(undefined)
  const [minRating, setMinRating] = useState<number | undefined>(undefined)
  const [minFee, setMinFee] = useState<number | undefined>(undefined)
  const [maxFee, setMaxFee] = useState<number | undefined>(undefined)
  const [items, setItems] = useState<any[]>([])
  const [page, setPage] = useState(1)
  async function search() {
    if (!auth.token) {
      navigate('/login')
      return
    }
    const { data } = await api.get('/api/lawyers/search', {
      params: { name: q, specialization, city, minExperience, minRating, minFee, maxFee, page }
    })
    setItems(data.lawyers || [])
  }
  useEffect(() => {
    setSpec(sp.get('specialization') || '')
    setQ(sp.get('q') || '')
    setCity(sp.get('city') || '')
  }, [sp])
  useEffect(() => { search() }, [page, q, specialization, city, minExperience, minRating, minFee, maxFee])
  return (
    <div className="space-y-3">
      <div className="flex justify-end gap-3">
        <Link to="/login" className="border border-slate-500 px-3 py-1 rounded hover:bg-slate-800">Sign In</Link>
        <Link to="/register" className="bg-yellow-500 text-black px-3 py-1 rounded">Sign Up</Link>
      </div>
      <h1 className="text-2xl font-bold">Find Lawyers</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
        <input className="border p-2 flex-1" placeholder="Search by name" value={q} onChange={e => setQ(e.target.value)} />
        <input className="border p-2" placeholder="Specialization" value={specialization} onChange={e => setSpec(e.target.value)} />
        <input className="border p-2" placeholder="City" value={city} onChange={e => setCity(e.target.value)} />
        <input className="border p-2" type="number" placeholder="Min Experience" value={minExperience ?? ''} onChange={e => setMinExp(e.target.value ? Number(e.target.value) : undefined)} />
        <input className="border p-2" type="number" placeholder="Min Rating" value={minRating ?? ''} onChange={e => setMinRating(e.target.value ? Number(e.target.value) : undefined)} />
        <input className="border p-2" type="number" placeholder="Min Fee" value={minFee ?? ''} onChange={e => setMinFee(e.target.value ? Number(e.target.value) : undefined)} />
        <input className="border p-2" type="number" placeholder="Max Fee" value={maxFee ?? ''} onChange={e => setMaxFee(e.target.value ? Number(e.target.value) : undefined)} />
        <button className="bg-blue-600 text-white px-4 py-2" onClick={search}>Search</button>
      </div>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {items.map(l => (
          <li key={l.id} className="p-3 border rounded">
            <div className="font-semibold">{l.fullName}</div>
            <div>{l.city} • {l.experience} yrs • ⭐ {l.rating}</div>
            <div>Chat ₹{l.chatFee} • Audio ₹{l.audioFee} • Video ₹{l.videoFee}</div>
            <Link className="text-blue-700 underline" to={`/lawyer/${l.id}`}>View Profile</Link>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <button className="border px-3" onClick={() => setPage(p => Math.max(1, p - 1))}>Prev</button>
        <button className="border px-3" onClick={() => setPage(p => p + 1)}>Next</button>
      </div>
    </div>
  )
}
