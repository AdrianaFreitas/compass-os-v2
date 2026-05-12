import { NextRequest, NextResponse } from 'next/server'
import { supabase } from '@/lib/db/supabase'
import { loadSystem, loadVersion } from '@/lib/versioning'
import { generateDossierPDF } from '@/lib/pdf/dossier-pdf'

export async function GET(
  request: NextRequest,
  { params }: { params: { systemId: string } }
) {
  const { systemId } = params
  const versionId = request.nextUrl.searchParams.get('versionId')

  let systemName: string
  let systemRow: Record<string, unknown>
  let evidence: unknown[]
  let threats: unknown[]
  let lexarch: unknown[]
  let friaContext: unknown = null
  let friaScenarios: unknown[] = []
  let friaDeployment: unknown = null
  let friaStakeholders: unknown[] = []
  let friaMitigations: unknown[] = []
  let versionLabel: string

  if (versionId) {
    // ── Historical version: all data comes from the snapshot ─────────────────
    let version: Awaited<ReturnType<typeof loadVersion>>
    try {
      version = await loadVersion(versionId)
    } catch {
      return NextResponse.json({ error: 'Version not found' }, { status: 404 })
    }

    if (version.systemId !== systemId) {
      return NextResponse.json({ error: 'Version does not belong to this system' }, { status: 400 })
    }

    const snap = version.snapshot
    systemRow = snap.system as unknown as Record<string, unknown>
    systemName = snap.system.name
    evidence = snap.evidence
    threats = snap.threat_model
    lexarch = snap.lexarch_results
    friaContext = snap.fria.context
    friaScenarios = snap.fria.scenarios
    friaDeployment = snap.fria.deployment
    friaStakeholders = snap.fria.stakeholders ?? []
    friaMitigations = snap.fria.scenarios.flatMap(
      (sc: Record<string, unknown>) => (sc.mitigations as unknown[] | undefined) ?? []
    )
    versionLabel = `v${version.versionNumber}`
  } else {
    // ── Current state: metadata from versioned store, data from legacy tables ─
    let current: Awaited<ReturnType<typeof loadSystem>>
    try {
      current = await loadSystem(systemId)
    } catch {
      return NextResponse.json({ error: 'System not found' }, { status: 404 })
    }

    const sys = current.snapshot.system
    systemName = sys.name
    systemRow = sys as unknown as Record<string, unknown>
    versionLabel = `v${current.versionNumber}`

    const [evidenceRes, threatRes, lexarchRes] = await Promise.all([
      supabase.from('evidence').select('*').eq('system_id', systemId).order('constituent').order('layer'),
      supabase.from('threat_model').select('*').eq('system_id', systemId),
      supabase.from('lexarch_results').select('*').eq('system_id', systemId).order('created_at', { ascending: false }),
    ])

    evidence = evidenceRes.data ?? []
    threats = threatRes.data ?? []
    lexarch = lexarchRes.data ?? []

    // Always query FRIA tables — fria_opted_in in the snapshot may be stale
    const [ctxRes, scenRes, depRes, stakeholderRes] = await Promise.all([
      supabase.from('fria_context').select('*').eq('system_id', systemId).maybeSingle(),
      supabase.from('fria_scenarios').select('*').eq('system_id', systemId).order('scenario_number').order('created_at'),
      supabase.from('fria_deployment').select('*').eq('system_id', systemId).maybeSingle(),
      supabase.from('fria_stakeholders').select('*').eq('system_id', systemId).order('created_at'),
    ])
    friaContext = ctxRes.data ?? null
    friaScenarios = scenRes.data ?? []
    friaDeployment = depRes.data ?? null
    friaStakeholders = stakeholderRes.data ?? []

    const scenarioIds = (friaScenarios as Array<{ id: string }>).map(s => s.id)
    if (scenarioIds.length > 0) {
      const { data: mits } = await supabase
        .from('fria_mitigations')
        .select('*')
        .in('scenario_id', scenarioIds)
      friaMitigations = mits ?? []
    }
  }

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  const generatedTimestamp = new Date().toISOString()

  const pdfBuffer = await generateDossierPDF({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    system: systemRow as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    evidence: evidence as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    threats: threats as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    lexarch: lexarch as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    friaContext: friaContext as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    friaScenarios: friaScenarios as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    friaDeployment: friaDeployment as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    friaStakeholders: friaStakeholders as any,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    friaMitigations: friaMitigations as any,
    generatedDate: `${generatedDate} (${versionLabel} · ${generatedTimestamp})`,
  })

  const safeName = systemName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  const dateStr = new Date().toISOString().split('T')[0]
  const filename = `${safeName}-dossier-${versionLabel}-${dateStr}.pdf`

  return new NextResponse(pdfBuffer as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
