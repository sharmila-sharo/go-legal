import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import FeatureCards from '../components/home/FeatureCards'
import Categories from '../components/home/Categories'
import HowItWorks from '../components/home/HowItWorks'
import CTA from '../components/home/CTA'

export default function Home() {
  const { auth } = useAuth()
  const navigate = useNavigate()
  return (
    <div className="min-h-screen bg-slate-800 text-white">
      <main className="max-w-6xl mx-auto px-4 py-12 grid md:grid-cols-2 gap-8 items-center">
        <div>
          <h1 className="text-4xl md:text-6xl font-extrabold leading-tight">
            Expert Legal Advice, <span className="text-yellow-400">On Demand.</span>
          </h1>
          <p className="mt-4 text-slate-200">
            Connect with verified top-tier lawyers for consultations via video, audio, or chat.
            Justice accessible to everyone, everywhere.
          </p>
          <div className="mt-6 flex gap-4">
            <button
              onClick={() => (auth.token ? navigate('/search') : navigate('/login'))}
              className="bg-yellow-500 text-black px-5 py-3 rounded shadow"
            >
              Find a Lawyer
            </button>
            <Link to="/register" className="border border-slate-300 px-5 py-3 rounded">Join as Lawyer</Link>
          </div>
          <div className="mt-6 flex gap-6 text-slate-300">
            <span>Verified Experts</span>
            <span>Secure Payments</span>
            <span>100% Confidential</span>
          </div>
        </div>
        <div>
          <div className="bg-white/10 rounded-xl p-4 shadow-lg">
            <img alt="Consultation" src="https://images.unsplash.com/photo-1557800636-894a64c1696f?q=80&w=1200&auto=format&fit=crop" className="rounded-md" />
            <div className="mt-3 text-sm text-slate-300">Your privacy is our priority</div>
          </div>
        </div>
      </main>
      <FeatureCards />
      <Categories />
      <HowItWorks />
      <CTA />
    </div>
  )
}
