import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadSystem } from '@/lib/versioning'
import { supabase } from '@/lib/db/supabase'
import { generateDossierMarkdown } from '@/lib/dossier-generator'
import DossierPreview from './DossierPreview'

export default async function DossierPage({ params }: { params: { id: string } }) {
  let systemData: Awaited<ReturnType<typeof loadSystem>> | null = null
  try {
    systemData = await loadSystem(params.id)
  } catch {
    notFound()
  }
  if (!systemData) notFound()

  const sys = systemData.snapshot.system
  const { versionId, versionNumber } = systemData

  // Evidence and threats still read from live legacy tables for current accuracy
  const [evidenceRes, threatRes, lexarchRes, friaContextRes, friaScenariosRes, friaDeploymentRes] = await Promise.all([
    supabase.from('evidence').select('*').eq('system_id', params.id).order('constituent').order('layer'),
    supabase.from('threat_model').select('*').eq('system_id', params.id),
    supabase.from('lexarch_results').select('*').eq('system_id', params.id).order('created_at', { ascending: false }),
    sys.fria_opted_in
      ? supabase.from('fria_context').select('*').eq('system_id', params.id).single()
      : Promise.resolve({ data: null }),
    sys.fria_opted_in
      ? supabase.from('fria_scenarios').select('*').eq('system_id', params.id).order('created_at')
      : Promise.resolve({ data: [] }),
    sys.fria_opted_in
      ? supabase.from('fria_deployment').select('*').eq('system_id', params.id).single()
      : Promise.resolve({ data: null }),
  ])

  const evidence = evidenceRes.data ?? []
  const threats = threatRes.data ?? []
  const lexarch = lexarchRes.data ?? []
  const friaContext = friaContextRes.data ?? null
  const friaScenarios = (friaScenariosRes.data ?? []) as unknown[]
  const friaDeployment = friaDeploymentRes.data ?? null

  // Build a system-like object for the markdown generator (expects legacy shape)
  const systemForMarkdown = {
    id: params.id,
    created_at: systemData.createdAt,
    name: sys.name,
    purpose: sys.purpose,
    sector: sys.sector,
    deployment_type: sys.deployment_type,
    jurisdictions: sys.jurisdictions,
    layers: sys.layers,
    base_model: sys.base_model,
    embedding_model: sys.embedding_model,
    vector_db: sys.vector_db,
    orchestration_framework: sys.orchestration_framework,
    third_party_plugins: sys.third_party_plugins,
    vendor_name: sys.vendor_name,
    vendor_assessment_status: sys.vendor_assessment_status,
    vendor_last_audit: sys.vendor_last_audit,
    risk_tier: sys.risk_tier,
    risk_article: sys.risk_article,
    fria_opted_in: sys.fria_opted_in,
    maturity_score: 'ml1', // calculated live in DossierPreview
  }

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric'
  })

  const markdown = generateDossierMarkdown(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    systemForMarkdown as any,
    evidence,
    threats,
    lexarch,
    generatedDate,
    friaContext,
    friaScenarios as Parameters<typeof generateDossierMarkdown>[6],
    friaDeployment,
  )

  const totalControls = evidence.length
  const checkedControls = evidence.filter(e => e.checked).length
  const pct = totalControls > 0 ? Math.round((checkedControls / totalControls) * 100) : 0

  return (
    <div className="min-h-screen flex flex-col">
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center gap-4 print:hidden">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm">COMPASS OS</Link>
        <span className="text-gray-700">/</span>
        <Link href={`/systems/${params.id}`} className="text-gray-400 hover:text-white transition-colors text-sm truncate">{sys.name}</Link>
        <span className="text-gray-700">/</span>
        <span className="text-sm text-white">Compliance Dossier</span>
        <span className="ml-auto text-xs text-gray-600 font-mono">v{versionNumber}</span>
      </nav>

      <main className="flex-1 max-w-4xl mx-auto w-full px-6 py-10">
        <DossierPreview
          systemName={sys.name}
          maturityScore="ml1"
          riskTier={sys.risk_tier ?? 'minimal'}
          riskArticle={sys.risk_article ?? ''}
          checkedControls={checkedControls}
          totalControls={totalControls}
          pct={pct}
          markdown={markdown}
          systemId={params.id}
          versionId={versionId}
          versionNumber={versionNumber}
        />

        <div className="flex justify-between pt-8 mt-8 border-t border-gray-800 print:hidden">
          <Link href={`/systems/${params.id}/evidence`} className="text-sm text-gray-400 hover:text-white transition-colors">
            ← Evidence Checklist
          </Link>
          <Link href={`/systems/${params.id}`} className="text-sm text-gray-400 hover:text-white transition-colors">
            Dashboard →
          </Link>
        </div>
      </main>
    </div>
  )
}
