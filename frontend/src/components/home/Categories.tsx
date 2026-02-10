import { Link } from 'react-router-dom'

const categories = [
  'Family Law', 'Criminal Law', 'Corporate Law', 'Property Law',
  'Employment Law', 'Tax Law', 'Immigration', 'IP Law'
]

export default function Categories() {
  return (
    <section className="bg-slate-900 text-white">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h2 className="text-2xl font-bold mb-4">Popular Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {categories.map(c => (
            <Link key={c} to={`/search?specialization=${encodeURIComponent(c)}`} className="border border-slate-700 rounded px-4 py-3 hover:bg-slate-800">
              {c}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
