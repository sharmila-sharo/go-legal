import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div>
          <div className="text-white font-bold text-lg">Go Legal</div>
          <p className="mt-3 text-sm">
            Connecting you with top-tier legal professionals for accessible, reliable justice.
          </p>
        </div>
        <div>
          <div className="text-white font-semibold">Platform</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link to="/search" className="hover:underline">Find a Lawyer</Link></li>
            <li><Link to="/register" className="hover:underline">For Lawyers</Link></li>
            <li><a href="#" className="hover:underline">Pricing</a></li>
          </ul>
        </div>
        <div>
          <div className="text-white font-semibold">Company</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="#" className="hover:underline">About Us</a></li>
            <li><a href="#" className="hover:underline">Careers</a></li>
            <li><a href="#" className="hover:underline">Contact</a></li>
            <li><Link to="/admin/login" className="hover:underline">Admin</Link></li>
          </ul>
        </div>
        <div>
          <div className="text-white font-semibold">Legal</div>
          <ul className="mt-3 space-y-2 text-sm">
            <li><a href="#" className="hover:underline">Privacy Policy</a></li>
            <li><a href="#" className="hover:underline">Terms of Service</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-800">
        <div className="max-w-6xl mx-auto px-4 py-6 text-xs text-slate-400">
          © 2026 Go Legal Inc. All rights reserved.
        </div>
      </div>
    </footer>
  )
}
