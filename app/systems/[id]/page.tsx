import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadSystem, listVersions } from '@/lib/versioning'
import { LAYER_LABELS } from '@/lib/data/compass-controls'
import { calculateSystemMaturity, type ScoredItem } from '@/lib/utils'
import type { Layer } from '@/lib/data/compass-controls'
import { friaRecommended } from '@/lib/data/fundamental-rights'
import { FriaSectionClient } from './FriaSectionClient'
import { ExportImportClient } from './ExportImportClient'
import { supabase } from '@/lib/db/supabase'

const RISK_TIER_STYLES: Record<string, string> = {
  unacceptable: 'bg-red-500/10 border-red-500/30 text-red-400',
  high: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  limited: 'bg-yellow-500/10 border-yellow-500/30 text-yellow-400',
  minimal: 'bg-green-500/10 border-green-500/30 text-green-400',
}

const MATURITY_STYLES: Record<string, { badge: string; label: string }> = {
  ml1: { badge: 'bg-red-500/10 border-red-500/30 text-red-400', label: 'ML-1 Initial' },
  ml2: { badge: 'bg-amber-500/10 border-amber-500/30 text-amber-400', label: 'ML-2 Managed' },
  ml3: { badge: 'bg-green-500/10 border-green-500/30 text-green-400', label: 'ML-3 Defined' },
}

const JURISDICTION_STYLES: Record<string, string> = {
  eu: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  us: 'bg-teal-500/10 border-teal-500/30 text-teal-400',
  cn: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
}

const STATUS_STYLES: Record<string, string> = {
  published: 'bg-green-500/10 border-green-500/30 text-green-400',
  draft: 'bg-gray-500/10 border-gray-500/30 text-gray-400',
  approved: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-400',
}

export default async function SystemDashboard({ params }: { params: { id: string } }) {
  // Load from versioned table; fall back gracefully
  let systemData: Awaited<ReturnType<typeof loadSystem>> | null = null
  try {
    systemData = await loadSystem(params.id)
  } catch {
    // System not yet in versioned tables — will show notFound below
  }

  if (!systemData) notFound()

  const sys = systemData.snapshot.system

  const [evidenceRes, threatRes, lexarchRes, versions] = await Promise.all([
    supabase
      .from('evidence')
      .select('checked, constituent, layer, evidence_type, retest_frequency, last_tested')
      .eq('system_id', params.id),
    supabase
      .from('threat_model')
      .select('id')
      .eq('system_id', params.id),
    supabase
      .from('lexarch_results')
      .select('id', { count: 'exact', head: true })
      .eq('system_id', params.id),
    listVersions(params.id),
  ])

  const evidenceRows = evidenceRes.data ?? []
  const threatCount = threatRes.data?.length ?? 0
  const lexarchCount = lexarchRes.count ?? 0

  const total = evidenceRows.length
  const checked = evidenceRows.filter(e => e.checked).length
  const progress = total > 0 ? Math.round((checked / total) * 100) : 0

  const liveMaturity = calculateSystemMaturity(evidenceRows as ScoredItem[], (sys.layers ?? []) as Layer[])
  const maturityConfig = MATURITY_STYLES[liveMaturity]

  const riskStyle = RISK_TIER_STYLES[sys.risk_tier ?? 'minimal']
  const jurisdictions = sys.jurisdictions ?? []

  const threatBadge =
    threatCount === 0
      ? { label: 'Threat model pending', style: 'bg-amber-500/10 border-amber-500/30 text-amber-400' }
      : threatCount >= 7
      ? { label: 'Threat model complete', style: 'bg-green-500/10 border-green-500/30 text-green-400' }
      : { label: `${threatCount}/7 answered`, style: 'bg-amber-500/10 border-amber-500/30 text-amber-400' }

  const friaRequired = friaRecommended(sys.sector ?? '', sys.risk_tier ?? 'minimal')
  const friaOptedIn = sys.fria_opted_in

  // Three-framework status
  const iso42001Soa = systemData.snapshot.iso42001?.soa ?? []
  const iso42001ImplementedCount = iso42001Soa.filter(e => e.implementation_status === 'implemented').length
  const iso42001AnyCount = iso42001Soa.filter(e => e.implementation_status !== 'not_started').length
  const friaHasRecommendation = !!(systemData.snapshot.fria?.deployment && Object.keys(systemData.snapshot.fria.deployment).length > 0)

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link href="/systems" className="text-gray-400 hover:text-white transition-colors text-sm">
          COMPASS OS
        </Link>
        <span className="text-gray-700">/</span>
        <span className="text-sm text-white font-medium truncate">{sys.name}</span>
        <div className="ml-auto">
          <ExportImportClient
            systemId={params.id}
            systemName={sys.name}
            exportCounts={{
              evidence: total,
              evidenceChecked: checked,
              threatModel: threatCount,
              lexarch: lexarchCount,
              hasFria: friaOptedIn,
            }}
          />
        </div>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10">
        {/* Header */}
        <div className="mb-8">
          <div className="flex flex-wrap items-start gap-3 mb-2">
            <h1 className="text-2xl font-bold text-white">{sys.name}</h1>

            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${riskStyle}`}>
              {sys.risk_tier?.replace('_', ' ').toUpperCase() ?? 'UNCLASSIFIED'} · {sys.risk_article}
            </span>

            <span className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${maturityConfig.badge}`}>
              {maturityConfig.label}
            </span>

            {jurisdictions.map(j => (
              <span
                key={j}
                className={`px-2.5 py-0.5 rounded-full border text-xs font-medium ${JURISDICTION_STYLES[j] ?? 'bg-gray-500/10 border-gray-500/30 text-gray-400'}`}
              >
                {j.toUpperCase()}
              </span>
            ))}
          </div>
          <p className="text-gray-400 text-sm max-w-2xl">{sys.purpose}</p>
        </div>

        {/* System info strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
          {[
            { label: 'Sector', value: sys.sector },
            { label: 'Deployment', value: sys.deployment_type?.toUpperCase() },
            { label: 'Jurisdictions', value: jurisdictions.map(j => j.toUpperCase()).join(' · ') },
            { label: 'Evidence', value: `${checked} / ${total} checked (${progress}%)` },
          ].map(({ label, value }) => (
            <div key={label} className="bg-gray-900 border border-gray-800 rounded-lg p-3">
              <div className="text-xs text-gray-500 mb-0.5">{label}</div>
              <div className="text-sm font-medium text-white">{value}</div>
            </div>
          ))}
        </div>

        {/* Layers in scope */}
        <div className="mb-8">
          <div className="text-xs text-gray-500 mb-2 uppercase tracking-wide">Layers in scope</div>
          <div className="flex flex-wrap gap-2">
            {(sys.layers ?? []).map(l => (
              <span key={l} className="px-2.5 py-1 bg-gray-800 border border-gray-700 rounded-md text-xs text-gray-300">
                {LAYER_LABELS[l as keyof typeof LAYER_LABELS] ?? l}
              </span>
            ))}
          </div>
        </div>

        {/* Evidence progress bar */}
        {total > 0 && (
          <div className="mb-8">
            <div className="flex justify-between text-xs text-gray-500 mb-1.5">
              <span>Evidence completion</span>
              <span>{progress}%</span>
            </div>
            <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 rounded-full transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Module grid + FRIA card */}
        <FriaSectionClient
          systemId={params.id}
          initialFriaOptedIn={friaOptedIn}
          friaRequired={friaRequired}
          threatBadge={threatBadge}
          iso42001ImplementedCount={iso42001ImplementedCount}
          iso42001AnyCount={iso42001AnyCount}
          friaHasRecommendation={friaHasRecommendation}
        />

        {/* AI SBoM section */}
        {(sys.base_model || sys.vendor_name) && (
          <div className="mt-8 p-5 bg-gray-900 border border-gray-800 rounded-xl">
            <h3 className="text-sm font-medium text-gray-300 mb-4">AI Software Bill of Materials</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { label: 'Base model', value: sys.base_model },
                { label: 'Embedding model', value: sys.embedding_model },
                { label: 'Vector DB', value: sys.vector_db },
                { label: 'Orchestration', value: sys.orchestration_framework },
                { label: 'Vendor', value: sys.vendor_name },
                { label: 'Vendor assessment', value: sys.vendor_assessment_status },
              ].filter(({ value }) => value).map(({ label, value }) => (
                <div key={label}>
                  <div className="text-xs text-gray-500 mb-0.5">{label}</div>
                  <div className="text-sm text-white">{value}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Version history */}
        {versions.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-3">
              Version history
            </h3>
            <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
              <div className="grid grid-cols-[auto_1fr_auto_auto] gap-x-4 px-4 py-2.5 border-b border-gray-800 text-xs font-medium text-gray-500 uppercase tracking-wide">
                <span>Ver.</span>
                <span>Change reason</span>
                <span>Date</span>
                <span>Status</span>
              </div>
              {versions.map((v, i) => (
                <div
                  key={v.id}
                  className={`grid grid-cols-[auto_1fr_auto_auto] gap-x-4 items-center px-4 py-3 text-sm border-b border-gray-800/50 last:border-0 ${i % 2 === 0 ? 'bg-gray-950' : 'bg-gray-900/50'}`}
                >
                  <span className="font-mono text-gray-400 text-xs">v{v.version_number}</span>
                  <span className="text-gray-300 truncate text-xs">{v.change_reason ?? '—'}</span>
                  <span className="text-gray-600 text-xs whitespace-nowrap">
                    {new Date(v.created_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                  {i === 0 ? (
                    <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${STATUS_STYLES[v.status] ?? STATUS_STYLES.draft}`}>
                      Current
                    </span>
                  ) : (
                    <Link
                      href={`/systems/${params.id}/versions/${v.id}`}
                      className="px-2 py-0.5 rounded border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 text-[10px] transition-colors whitespace-nowrap"
                    >
                      View →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
