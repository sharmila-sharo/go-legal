export default function FeatureCards() {
  const items = [
    { title: 'Verified Experts', desc: 'Every lawyer undergoes rigorous verification.', icon: '✅' },
    { title: 'Secure Payments', desc: 'Transparent pricing and secure checkout.', icon: '🔒' },
    { title: '100% Confidential', desc: 'Your privacy is our priority.', icon: '🛡️' }
  ]
  return (
    <section className="bg-slate-800 text-white">
      <div className="max-w-6xl mx-auto px-4 py-10 grid md:grid-cols-3 gap-6">
        {items.map(i => (
          <div key={i.title} className="bg-slate-700 rounded-lg p-6 shadow">
            <div className="text-3xl">{i.icon}</div>
            <h3 className="mt-2 text-xl font-semibold">{i.title}</h3>
            <p className="mt-1 text-slate-200">{i.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
