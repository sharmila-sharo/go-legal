import { Link } from 'react-router-dom'

export default function CTA() {
  return (
    <section className="bg-yellow-500 text-black">
      <div className="max-w-6xl mx-auto px-4 py-10 flex items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-extrabold">Ready to get legal help?</h2>
          <p className="mt-1">Join thousands who found the right representation through Go Legal.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/search" className="bg-black text-white px-5 py-3 rounded">Find a Lawyer</Link>
          <Link to="/register" className="border border-black px-5 py-3 rounded">Join as Lawyer</Link>
        </div>
      </div>
    </section>
  )
}
