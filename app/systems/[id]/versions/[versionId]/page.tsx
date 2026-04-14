import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadVersion } from '@/lib/versioning'
import { RestoreVersionButton } from './RestoreVersionButton'

export default async function VersionPage({
  params,
}: {
  params: { id: string; versionId: string }
}) {
  let version: Awaited<ReturnType<typeof loadVersion>> | null = null
  try {
    version = await loadVersion(params.versionId)
  } catch {
    notFound()
  }
  if (!version) notFound()

  // Verify the version belongs to this system
  if (version.systemId !== params.id) notFound()

  const sys = version.snapshot.system
  const savedDate = new Date(version.createdAt).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const savedTime = new Date(version.createdAt).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  })

  const evidence = version.snapshot.evidence
  const threats = version.snapshot.threat_model
  const lexarch = version.snapshot.lexarch_results

  const checkedControls = evidence.filter(e => e.checked).length
  const totalControls = evidence.length
  const pct = totalControls > 0 ? Math.round((checkedControls / totalControls) * 100) : 0

  const RISK_COLORS: Record<string, string> = {
    unacceptable: 'text-red-400 bg-red-500/10 border-red-500/30',
    high: 'text-amber-400 bg-amber-500/10 border-amber-500/30',
    limited: 'text-yellow-400 bg-yellow-500/10 border-yellow-500/30',
    minimal: 'text-green-400 bg-green-500/10 border-green-500/30',
  }
  const riskStyle = RISK_COLORS[sys.risk_tier ?? 'minimal']

  return (
    <div className="min-h-screen flex flex-col bg-gray-950 text-white">
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm">
          COMPASS OS
        </Link>
        <span className="text-gray-700">/</span>
        <Link
          href={`/systems/${params.id}`}
          className="text-gray-400 hover:text-white transition-colors text-sm truncate"
        >
          {sys.name}
        </Link>
        <span className="text-gray-700">/</span>
        <span className="text-sm text-white font-medium">
          Version {version.versionNumber}
        </span>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10 space-y-8">

        {/* Historical banner */}
        <div className="flex items-start gap-3 p-4 rounded-xl border border-amber-500/30 bg-amber-500/10">
          <svg className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-amber-400">
              Historical version {version.versionNumber} — saved {savedDate} at {savedTime}
            </p>
            {version.changeReason && (
              <p className="text-xs text-amber-300/70 mt-0.5">{version.changeReason}</p>
            )}
          </div>
          <RestoreVersionButton
            systemId={params.id}
            versionNumber={version.versionNumber}
            snapshot={version.snapshot as unknown as Record<string, unknown>}
          />
        </div>

        {/* System overview */}
        <section>
          <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">System</h2>
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h1 className="text-xl font-bold text-white">{sys.name}</h1>
                {sys.purpose && <p className="text-sm text-gray-400 mt-1 max-w-prose">{sys.purpose}</p>}
              </div>
              {sys.risk_tier && (
                <span className={`px-2.5 py-1 rounded-full border text-xs font-medium flex-shrink-0 ${riskStyle}`}>
                  {sys.risk_tier.replace('_', ' ').toUpperCase()}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-2 border-t border-gray-800 text-sm">
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Sector</div>
                <div className="text-gray-200">{sys.sector ?? '—'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Deployment type</div>
                <div className="text-gray-200">{sys.deployment_type ?? '—'}</div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Jurisdictions</div>
                <div className="text-gray-200">
                  {sys.jurisdictions.length > 0 ? sys.jurisdictions.map(j => j.toUpperCase()).join(', ') : '—'}
                </div>
              </div>
              <div>
                <div className="text-xs text-gray-500 mb-0.5">Layers</div>
                <div className="text-gray-200">
                  {sys.layers.length > 0 ? sys.layers.join(', ') : '—'}
                </div>
              </div>
              {sys.risk_article && (
                <div>
                  <div className="text-xs text-gray-500 mb-0.5">Risk article</div>
                  <div className="text-gray-200">{sys.risk_article}</div>
                </div>
              )}
              <div>
                <div className="text-xs text-gray-500 mb-0.5">FRIA</div>
                <div className="text-gray-200">{sys.fria_opted_in ? 'Yes' : 'No'}</div>
              </div>
            </div>
          </div>
        </section>

        {/* AI SBoM */}
        {(sys.base_model || sys.embedding_model || sys.vector_db || sys.orchestration_framework) && (
          <section>
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">AI SBoM</h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                {sys.base_model && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Base model</div>
                    <div className="text-gray-200 font-mono text-xs">{sys.base_model}</div>
                  </div>
                )}
                {sys.embedding_model && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Embedding model</div>
                    <div className="text-gray-200 font-mono text-xs">{sys.embedding_model}</div>
                  </div>
                )}
                {sys.vector_db && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Vector DB</div>
                    <div className="text-gray-200 font-mono text-xs">{sys.vector_db}</div>
                  </div>
                )}
                {sys.orchestration_framework && (
                  <div>
                    <div className="text-xs text-gray-500 mb-0.5">Orchestration</div>
                    <div className="text-gray-200 font-mono text-xs">{sys.orchestration_framework}</div>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Evidence snapshot */}
        <section>
          <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">Evidence (snapshot)</h2>
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">Total controls</div>
              <div className="text-2xl font-bold text-white">{totalControls}</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">Checked</div>
              <div className="text-2xl font-bold text-indigo-400">{checkedControls}</div>
            </div>
            <div className={`rounded-xl p-4 border ${pct === 100 ? 'bg-green-500/10 border-green-500/30' : 'bg-gray-900 border-gray-800'}`}>
              <div className="text-xs text-gray-500 mb-1">Completion</div>
              <div className={`text-2xl font-bold ${pct === 100 ? 'text-green-400' : 'text-white'}`}>{pct}%</div>
            </div>
          </div>
        </section>

        {/* Threat model snapshot */}
        {threats.length > 0 && (
          <section>
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">
              Threat model (snapshot)
            </h2>
            <div className="bg-gray-900 border border-gray-800 rounded-xl divide-y divide-gray-800">
              {threats.map(t => (
                <div key={t.question_id} className="flex items-center gap-4 px-5 py-3">
                  <span className="text-xs font-mono text-gray-500 flex-shrink-0 w-14">{t.question_id}</span>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium flex-shrink-0 ${
                    t.answer === 'yes' ? 'bg-green-500/10 text-green-400' :
                    t.answer === 'no' ? 'bg-red-500/10 text-red-400' :
                    t.answer === 'partial' ? 'bg-amber-500/10 text-amber-400' :
                    'bg-gray-800 text-gray-500'
                  }`}>
                    {t.answer?.toUpperCase() ?? 'UNKNOWN'}
                  </span>
                  {t.notes && (
                    <span className="text-xs text-gray-500 truncate">{t.notes}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* LexArch snapshot */}
        {lexarch.length > 0 && (
          <section>
            <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">
              LexArch compilations (snapshot)
            </h2>
            <div className="space-y-2">
              {lexarch.map((r, i) => (
                <div key={i} className="bg-gray-900 border border-gray-800 rounded-xl px-5 py-3 flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-white truncate">{r.control_name ?? 'Unnamed control'}</div>
                    <div className="text-xs text-gray-500">{r.layer} · {r.constituent}</div>
                  </div>
                  {r.maturity_level && (
                    <span className="text-xs font-mono text-gray-400 flex-shrink-0">{r.maturity_level}</span>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Footer nav */}
        <div className="flex items-center justify-between pt-4 border-t border-gray-800">
          <Link
            href={`/systems/${params.id}`}
            className="text-sm text-gray-400 hover:text-white transition-colors"
          >
            ← Back to dashboard
          </Link>
          <span className="text-xs text-gray-600 font-mono">
            Version {version.versionNumber} · {version.status}
          </span>
        </div>
      </main>
    </div>
  )
}
