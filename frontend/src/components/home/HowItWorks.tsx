export default function HowItWorks() {
  const steps = [
    { n: 1, title: 'Find and Compare', desc: 'Search, filter, and review lawyer profiles.' },
    { n: 2, title: 'Book and Pay', desc: 'Choose slot, confirm booking, pay securely.' },
    { n: 3, title: 'Consult and Resolve', desc: 'Chat, audio, or video — all recorded securely.' }
  ]
  return (
    <section className="bg-slate-800 text-white">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h2 className="text-2xl font-bold mb-6">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          {steps.map(s => (
            <div key={s.n} className="bg-slate-700 rounded-lg p-6 shadow">
              <div className="text-4xl font-extrabold text-yellow-400">{s.n}</div>
              <h3 className="mt-2 text-xl font-semibold">{s.title}</h3>
              <p className="mt-1 text-slate-200">{s.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
