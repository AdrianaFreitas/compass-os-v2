import { supabase } from '@/lib/db/supabase'

export const CURRENT_SCHEMA_VERSION = '1.0'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface SystemSnapshot {
  schema_version: string
  system: {
    name: string
    purpose: string | null
    sector: string | null
    deployment_type: string | null
    jurisdictions: string[]
    layers: string[]
    base_model: string | null
    embedding_model: string | null
    vector_db: string | null
    orchestration_framework: string | null
    third_party_plugins: string[] | null
    vendor_name: string | null
    vendor_assessment_status: string | null
    vendor_last_audit: string | null
    risk_tier: string | null
    risk_article: string | null
    fria_opted_in: boolean
    legacy_id: string
  }
  threat_model: Array<{
    question_id: string
    answer: string | null
    notes: string | null
  }>
  evidence: Array<{
    control_id: string
    label: string | null
    evidence_type: string | null
    layer: string | null
    constituent: string | null
    checked: boolean
    last_tested: string | null
    retest_frequency: string | null
    owasp_ref: string | null
    thesis_ref: string | null
    notes: string | null
    file_url: string | null
  }>
  lexarch_results: Array<{
    article_text: string | null
    layer: string | null
    constituent: string | null
    control_name: string | null
    eoe_items: string[]
    poe_items: string[]
    maturity_level: string | null
    thesis_ref: string | null
    owasp_ref: string | null
    created_at: string
  }>
  fria: {
    context: Record<string, unknown> | null
    scenarios: Array<Record<string, unknown>>
    deployment: Record<string, unknown> | null
    stakeholders: Array<Record<string, unknown>>
  }
  iso42001: {
    scope_statement: string | null
    org_role: 'provider' | 'deployer' | 'both' | null
    aims_maturity: string | null
    last_internal_audit: string | null
    next_review_date: string | null
    soa: Array<{
      control_id: string
      applicable: boolean
      inclusion_reason: string | null
      implementation_status: 'not_started' | 'planned' | 'partial' | 'implemented'
      owner: string | null
      evidence_refs: string[]
      notes: string | null
    }>
    clauses: Array<{
      clause_id: string
      status: 'compliant' | 'partial' | 'non_compliant' | 'not_assessed'
      answers: string[]
      evidence: string | null
      notes: string | null
    }>
  }
}

export interface VersionedSystem {
  systemId: string
  versionId: string
  versionNumber: number
  schemaVersion: string
  status: string
  createdAt: string
  changeReason: string | null
  snapshot: SystemSnapshot
  isHistorical?: boolean
}

// ─── Schema defaults ──────────────────────────────────────────────────────────

// Apply safe defaults for any fields missing in older snapshots.
// Add new fields here as the schema evolves — never break old records.
export function applySchemaDefaults(snapshot: Record<string, unknown>): SystemSnapshot {
  const s = JSON.parse(JSON.stringify(snapshot ?? {})) as Record<string, unknown>

  // System defaults
  const sys = (s.system ?? {}) as Record<string, unknown>
  sys.fria_opted_in = sys.fria_opted_in ?? false
  sys.jurisdictions = sys.jurisdictions ?? []
  sys.layers = sys.layers ?? []
  s.system = sys

  // Module defaults
  s.threat_model = s.threat_model ?? []
  s.evidence = s.evidence ?? []
  s.lexarch_results = s.lexarch_results ?? []

  // FRIA defaults — safe for old snapshots that predate FRIA
  const fria = (s.fria ?? {}) as Record<string, unknown>
  fria.context = fria.context ?? null
  fria.scenarios = fria.scenarios ?? []
  fria.deployment = fria.deployment ?? null
  fria.stakeholders = fria.stakeholders ?? []

  // FRIA deployment fields added in later iterations
  if (fria.deployment) {
    const dep = fria.deployment as Record<string, unknown>
    dep.monitoring_measures = dep.monitoring_measures ?? []
    dep.governance_committee = dep.governance_committee ?? null
    dep.fria_review_cycle = dep.fria_review_cycle ?? null
    dep.residual_risk_overall = dep.residual_risk_overall ?? 'Not yet assessed'
    dep.methodology_notes = dep.methodology_notes ?? null
    dep.methodology_limitations = dep.methodology_limitations ?? null
    dep.complaint_channel = dep.complaint_channel ?? null
    fria.deployment = dep
  }

  s.fria = fria

  // ISO 42001 defaults — safe for old snapshots that predate v2.0
  const iso = (s.iso42001 ?? {}) as Record<string, unknown>
  iso.scope_statement = iso.scope_statement ?? null
  iso.org_role = iso.org_role ?? null
  iso.aims_maturity = iso.aims_maturity ?? null
  iso.last_internal_audit = iso.last_internal_audit ?? null
  iso.next_review_date = iso.next_review_date ?? null
  iso.soa = iso.soa ?? []
  iso.clauses = iso.clauses ?? []
  s.iso42001 = iso

  return s as unknown as SystemSnapshot
}

// ─── Read ─────────────────────────────────────────────────────────────────────

// Load the current (latest) version of a system
export async function loadSystem(systemId: string): Promise<VersionedSystem> {
  const { data, error } = await supabase
    .from('ai_systems_current')
    .select('*')
    .eq('ai_system_id', systemId)
    .single()

  if (error || !data) throw new Error(`System not found: ${systemId}`)

  return {
    systemId,
    versionId: data.version_id as string,
    versionNumber: data.version_number as number,
    schemaVersion: data.schema_version as string,
    status: data.status as string,
    createdAt: data.created_at as string,
    changeReason: (data.change_reason as string | null) ?? null,
    snapshot: applySchemaDefaults(data.snapshot as Record<string, unknown>),
  }
}

// Load a specific historical version (read-only)
export async function loadVersion(versionId: string): Promise<VersionedSystem> {
  const { data, error } = await supabase
    .from('ai_system_versions')
    .select('*')
    .eq('id', versionId)
    .single()

  if (error || !data) throw new Error(`Version not found: ${versionId}`)

  return {
    systemId: data.ai_system_id as string,
    versionId: data.id as string,
    versionNumber: data.version_number as number,
    schemaVersion: data.schema_version as string,
    status: data.status as string,
    createdAt: data.created_at as string,
    changeReason: (data.change_reason as string | null) ?? null,
    snapshot: applySchemaDefaults(data.snapshot as Record<string, unknown>),
    isHistorical: true,
  }
}

// List all versions for a system (for version history UI)
export async function listVersions(systemId: string) {
  const { data, error } = await supabase
    .from('ai_system_versions')
    .select('id, version_number, schema_version, status, created_at, change_reason')
    .eq('ai_system_id', systemId)
    .order('version_number', { ascending: false })

  if (error) throw error
  return (data ?? []) as Array<{
    id: string
    version_number: number
    schema_version: string
    status: string
    created_at: string
    change_reason: string | null
  }>
}

// List all systems (for landing page)
export async function listSystems() {
  const { data, error } = await supabase
    .from('ai_systems_current')
    .select('ai_system_id, version_id, version_number, status, created_at, snapshot')
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map(row => {
    const snap = (row.snapshot as Record<string, unknown> | null) ?? {}
    const sys = (snap.system as Record<string, unknown> | null) ?? {}
    return {
      id: row.ai_system_id as string,
      versionId: row.version_id as string,
      versionNumber: row.version_number as number,
      status: row.status as string,
      createdAt: row.created_at as string,
      name: (sys.name as string | null) ?? 'Unnamed system',
      sector: (sys.sector as string | null) ?? null,
      riskTier: (sys.risk_tier as string | null) ?? null,
      riskArticle: (sys.risk_article as string | null) ?? null,
      friaOptedIn: (sys.fria_opted_in as boolean | null) ?? false,
      jurisdictions: (sys.jurisdictions as string[] | null) ?? [],
    }
  })
}

// ─── Write ────────────────────────────────────────────────────────────────────

// Save creates a new version — never mutates existing rows
export async function saveSystem(
  systemId: string,
  snapshot: Record<string, unknown>,
  changeReason: string = 'User save',
  status: 'draft' | 'published' | 'approved' = 'published'
) {
  // Get current version number
  const { data: current } = await supabase
    .from('ai_systems_current')
    .select('version_number')
    .eq('ai_system_id', systemId)
    .single()

  const nextVersion = ((current?.version_number as number | null) ?? 0) + 1

  const { data, error } = await supabase
    .from('ai_system_versions')
    .insert({
      ai_system_id: systemId,
      version_number: nextVersion,
      schema_version: CURRENT_SCHEMA_VERSION,
      status,
      change_reason: changeReason,
      snapshot: {
        ...snapshot,
        schema_version: CURRENT_SCHEMA_VERSION,
      },
    })
    .select()
    .single()

  if (error) throw error
  return data
}

// Register a brand new system and create version 1
export async function createSystem(snapshot: Record<string, unknown>, name: string) {
  const { data: newSystem, error: sysErr } = await supabase
    .from('ai_systems')
    .insert({ name })
    .select()
    .single()

  if (sysErr || !newSystem) throw sysErr ?? new Error('Failed to create system')

  await saveSystem(newSystem.id as string, snapshot, 'Initial registration', 'published')
  return newSystem.id as string
}

// ─── Sync snapshot from legacy tables ────────────────────────────────────────

// Build a fresh snapshot from all legacy tables for a given systemId,
// then append it as a new version. Called after any significant save.
export async function syncSnapshot(
  systemId: string,
  changeReason: string = 'Auto-snapshot'
): Promise<void> {
  // Fetch system row
  const { data: system } = await supabase
    .from('systems')
    .select('*')
    .eq('id', systemId)
    .single()

  if (!system) return // system not in legacy table — skip

  const [
    { data: evidence },
    { data: threatModel },
    { data: lexarch },
    { data: friaContext },
    { data: friaScenarios },
    { data: friaDeployment },
    { data: friaStakeholders },
  ] = await Promise.all([
    supabase.from('evidence').select('*').eq('system_id', systemId),
    supabase.from('threat_model').select('*').eq('system_id', systemId),
    supabase.from('lexarch_results').select('*').eq('system_id', systemId).order('created_at'),
    supabase.from('fria_context').select('*').eq('system_id', systemId).maybeSingle(),
    supabase.from('fria_scenarios').select('*').eq('system_id', systemId).order('scenario_number').order('created_at'),
    supabase.from('fria_deployment').select('*').eq('system_id', systemId).maybeSingle(),
    supabase.from('fria_stakeholders').select('*').eq('system_id', systemId).order('created_at'),
  ])

  // Fetch mitigations for all scenarios
  const allMitigations: Record<string, unknown>[] = []
  if (friaScenarios && friaScenarios.length > 0) {
    const ids = friaScenarios.map((s: Record<string, unknown>) => s.id as string)
    const { data: mits } = await supabase
      .from('fria_mitigations')
      .select('*')
      .in('scenario_id', ids)
    if (mits) allMitigations.push(...(mits as Record<string, unknown>[]))
  }

  const snapshot: Record<string, unknown> = {
    schema_version: CURRENT_SCHEMA_VERSION,
    system: {
      name: system.name,
      purpose: system.purpose ?? null,
      sector: system.sector ?? null,
      deployment_type: system.deployment_type ?? null,
      jurisdictions: system.jurisdictions ?? [],
      layers: system.layers ?? [],
      base_model: system.base_model ?? null,
      embedding_model: system.embedding_model ?? null,
      vector_db: system.vector_db ?? null,
      orchestration_framework: system.orchestration_framework ?? null,
      third_party_plugins: system.third_party_plugins ?? null,
      vendor_name: system.vendor_name ?? null,
      vendor_assessment_status: system.vendor_assessment_status ?? null,
      vendor_last_audit: system.vendor_last_audit ?? null,
      risk_tier: system.risk_tier ?? null,
      risk_article: system.risk_article ?? null,
      fria_opted_in: system.fria_opted_in ?? false,
      legacy_id: system.id,
    },
    threat_model: (threatModel ?? []).map((row: Record<string, unknown>) => ({
      question_id: row.question_id,
      answer: row.answer ?? null,
      notes: row.notes ?? null,
    })),
    evidence: (evidence ?? []).map((row: Record<string, unknown>) => ({
      control_id: row.control_id,
      label: row.label ?? null,
      evidence_type: row.evidence_type ?? null,
      layer: row.layer ?? null,
      constituent: row.constituent ?? null,
      checked: row.checked ?? false,
      last_tested: row.last_tested ?? null,
      retest_frequency: row.retest_frequency ?? null,
      owasp_ref: row.owasp_ref ?? null,
      thesis_ref: row.thesis_ref ?? null,
      notes: row.notes ?? null,
      file_url: row.file_url ?? null,
    })),
    lexarch_results: (lexarch ?? []).map((row: Record<string, unknown>) => ({
      article_text: row.article_text ?? null,
      layer: row.layer ?? null,
      constituent: row.constituent ?? null,
      control_name: row.control_name ?? null,
      eoe_items: row.eoe_items ?? [],
      poe_items: row.poe_items ?? [],
      maturity_level: row.maturity_level ?? null,
      thesis_ref: row.thesis_ref ?? null,
      owasp_ref: row.owasp_ref ?? null,
      created_at: row.created_at,
    })),
    fria: {
      context: friaContext ?? null,
      scenarios: (friaScenarios ?? []).map((scenario: Record<string, unknown>) => ({
        ...scenario,
        mitigations: allMitigations
          .filter((m: Record<string, unknown>) => m.scenario_id === scenario.id)
          .map((m: Record<string, unknown>) => ({
            mitigation_type: m.mitigation_type ?? null,
            description: m.description ?? null,
            effectiveness_justification: m.effectiveness_justification ?? null,
            status: m.status ?? null,
            residual_risk: m.residual_risk ?? null,
            expected_effectiveness: m.expected_effectiveness ?? null,
          })),
      })),
      deployment: friaDeployment ?? null,
      stakeholders: friaStakeholders ?? [],
    },
    // iso42001 is not stored in legacy tables — it lives only in the snapshot.
    // On syncSnapshot we preserve existing iso42001 data from the current version.
    iso42001: await (async () => {
      const { data: current } = await supabase
        .from('ai_systems_current')
        .select('snapshot')
        .eq('ai_system_id', systemId)
        .single()
      if (current?.snapshot) {
        const prev = current.snapshot as Record<string, unknown>
        if (prev.iso42001) return prev.iso42001 as Record<string, unknown>
      }
      return { scope_statement: null, org_role: null, aims_maturity: null, last_internal_audit: null, next_review_date: null, soa: [], clauses: [] }
    })(),
  }

  // Ensure ai_systems row exists (create if missing — idempotent)
  const { error: upsertErr } = await supabase
    .from('ai_systems')
    .upsert(
      { id: systemId, name: system.name, created_at: system.created_at, created_by: 'system' },
      { onConflict: 'id' }
    )

  if (upsertErr) throw upsertErr

  await saveSystem(systemId, snapshot, changeReason)
}
