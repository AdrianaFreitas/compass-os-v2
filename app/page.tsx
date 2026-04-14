import Link from 'next/link'
import { listSystems } from '@/lib/versioning'
import { HeroActions } from './HeroActions'
import { LandingImportClient } from './LandingImportClient'
import { DeleteSystemButton } from './DeleteSystemButton'

// ─── Module overview data ─────────────────────────────────────────────────────

const MODULES = [
  { icon: '⬡', name: 'Registration', desc: 'Register AI systems with sector, deployment type, jurisdiction, and AI SBoM.' },
  { icon: '⚖', name: 'Risk Classification', desc: 'Automatic EU AI Act risk tier classification and OWASP LLM threat model.' },
  { icon: '◫', name: 'Jurisdiction Matrix', desc: 'HCD overlap mapping across EU AI Act, NIST AI RMF, and China GB/T 45654.' },
  { icon: '✦', name: 'LexArch Compiler', desc: 'Claude API translates any regulatory article into COMPASS technical controls.' },
  { icon: '▦', name: 'Evidence Checklist', desc: 'Layer-by-layer evidence collection with ML-1/2/3 maturity heatmap scoring.' },
  { icon: '☰', name: 'Compliance Dossier', desc: 'EU AI Act Art. 11-structured dossier exported as PDF and Markdown.' },
  { icon: '⛊', name: 'FRIA', desc: 'Fundamental Rights Impact Assessment per EU AI Act Art. 27 and ECNL/DIHR Guide.' },
]

// ─── Styles ────────────────────────────────────────────────────────────────────

const RISK_TIER_STYLES: Record<string, string> = {
  unacceptable: 'bg-red-500/10 border-red-500/30 text-red-400',
  high: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  limited: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
  minimal: 'bg-green-500/10 border-green-500/30 text-green-400',
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default async function HomePage() {
  // Read from the new versioned view — falls back to empty if tables don't exist yet
  let systems: Awaited<ReturnType<typeof listSystems>> = []
  try {
    systems = await listSystems()
  } catch {
    // versioned tables not yet set up — show empty state
  }

  return (
    <div className="bg-gray-950 text-white">

      {/* ── SECTION 1: Hero (full viewport height) ─────────────────────────── */}
      <section className="min-h-screen flex flex-col">

        {/* Nav */}
        <nav className="border-b border-gray-800 px-6 py-4 flex items-center justify-between flex-shrink-0">
          <span className="font-semibold tracking-tight text-white">
            COMPASS <span className="text-indigo-400">OS</span>
          </span>
          <span className="text-xs text-gray-500 font-mono">Proof of Concept</span>
        </nav>

        {/* Hero content */}
        <main className="flex-1 flex flex-col items-center justify-center px-6 text-center max-w-3xl mx-auto w-full">

          {/* Framework badge */}
          <div className="mb-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-400 text-xs font-mono">
              EU AI Act · NIST AI RMF · ISO 42001 · OWASP LLM Top 10
            </span>
          </div>

          {/* Headline */}
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-white mb-4">
            AI Governance,<br />
            <span className="text-indigo-400">mapped and auditable.</span>
          </h1>

          {/* Description */}
          <p className="text-gray-400 text-lg mb-10 max-w-xl">
            Register your AI system, classify its risk tier, map controls across jurisdictions,
            score your evidence maturity, and export a regulator-ready compliance dossier.
          </p>

          {/* CTA buttons */}
          <HeroActions />

          {/* Three feature cards */}
          <div className="mt-20 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left w-full">
            {[
              { title: 'Risk Classification', desc: 'EU AI Act tier (Art. 5/6/50) + OWASP LLM threat model across 7 risk vectors.' },
              { title: 'Jurisdiction Mapping', desc: '10 universal + 4 divergent controls across EU, US, and China with artifact reuse.' },
              { title: 'Evidence Maturity', desc: '40+ controls scored ML-1 to ML-3 per IEC 62443 — deterministic, no AI scoring.' },
            ].map(item => (
              <div key={item.title} className="p-4 rounded-lg border border-gray-800 bg-gray-900">
                <h3 className="font-medium text-white mb-1">{item.title}</h3>
                <p className="text-sm text-gray-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </main>

        {/* Scroll hint */}
        <div className="flex flex-col items-center gap-1 pb-8 text-gray-600 flex-shrink-0">
          <span className="text-[11px] tracking-widest uppercase">Scroll</span>
          <svg className="w-4 h-4 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </section>

      {/* ── SECTION 2: Module overview cards ───────────────────────────────── */}
      <section className="border-t border-gray-800 px-6 py-16">
        <div className="max-w-5xl mx-auto">
          <p className="text-[10px] font-medium text-gray-600 uppercase tracking-widest mb-6">
            What&rsquo;s inside
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {MODULES.map(m => (
              <div key={m.name} className="p-4 bg-gray-900 border border-gray-800 rounded-xl">
                <div className="text-gray-500 text-lg mb-2 leading-none">{m.icon}</div>
                <h3 className="text-sm font-semibold text-white mb-1">{m.name}</h3>
                <p className="text-xs text-gray-500 leading-relaxed">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── SECTION 3: Registered systems ──────────────────────────────────── */}
      <section className="border-t border-gray-800 px-6 py-12" id="systems">
        <div className="max-w-4xl mx-auto">

          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-base font-semibold text-white">Your AI systems</h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {systems.length === 0
                  ? 'No systems registered yet.'
                  : `${systems.length} system${systems.length === 1 ? '' : 's'} registered`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <LandingImportClient />
              <Link
                href="/register"
                className="px-3 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition-colors"
              >
                + Register new system
              </Link>
            </div>
          </div>

          {systems.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center border border-gray-800 rounded-xl bg-gray-900/50">
              <p className="text-sm text-gray-400 mb-4">
                No systems registered yet. Register your first AI system or load a demo to get started.
              </p>
              <Link
                href="/register"
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium rounded-lg transition-colors"
              >
                Register AI system
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {systems.map(system => {
                const riskStyle = RISK_TIER_STYLES[system.riskTier ?? 'minimal']
                const createdAt = new Date(system.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric', month: 'short', year: 'numeric',
                })

                return (
                  <div key={system.id} className="flex items-center gap-2">
                    <Link
                      href={`/systems/${system.id}`}
                      className="flex-1 flex items-center gap-4 px-5 py-4 bg-gray-900 border border-gray-800 rounded-xl hover:border-gray-600 transition-colors group"
                    >
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-white group-hover:text-indigo-300 transition-colors truncate">
                          {system.name}
                        </div>
                        <div className="text-xs text-gray-500 truncate">{system.sector}</div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0 flex-wrap justify-end">
                        <span className={`px-2 py-0.5 rounded-full border text-xs font-medium ${riskStyle}`}>
                          {system.riskTier?.replace('_', ' ').toUpperCase() ?? 'UNCLASSIFIED'}
                        </span>
                        <span className="text-xs font-mono text-gray-600">v{system.versionNumber}</span>
                        {system.jurisdictions.length > 0 && (
                          <span className="text-xs text-gray-600">
                            {system.jurisdictions.map(j => j.toUpperCase()).join(' · ')}
                          </span>
                        )}
                        {system.friaOptedIn && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                            FRIA
                          </span>
                        )}
                        <span className="text-xs text-gray-600 hidden sm:block">{createdAt}</span>
                        <span className="text-xs text-indigo-400 group-hover:text-indigo-300 transition-colors">
                          Open →
                        </span>
                      </div>
                    </Link>
                    <DeleteSystemButton systemId={system.id} systemName={system.name} />
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-800 px-6 py-6 text-center">
        <p className="text-xs text-gray-700">
          COMPASS OS · EU AI Act Art. 27 · ECNL/DIHR FRIA Guide (Dec 2025) · Master&rsquo;s research by Adriana Freitas
        </p>
      </footer>

    </div>
  )
}
