'use server'

import { supabase } from '@/lib/db/supabase'
import { classifyRisk } from '@/lib/data/eu-ai-act-tree'
import { COMPASS_CONTROLS } from '@/lib/data/compass-controls'
import { SEED_SYSTEMS } from '@/lib/data/seed-systems'
import { syncSnapshot, loadSystem, saveSystem } from '@/lib/versioning'

export async function loadDemoSystem(seedId: string): Promise<string> {
  const seed = SEED_SYSTEMS.find(s => s.id === seedId)
  if (!seed) throw new Error(`Unknown seed system: ${seedId}`)

  const { system: s } = seed
  const classification = classifyRisk(s.purpose, s.sector)

  const { data: system, error: sysError } = await supabase
    .from('systems')
    .insert({
      name: s.name,
      purpose: s.purpose,
      sector: s.sector,
      deployment_type: s.deployment_type,
      jurisdictions: s.jurisdictions,
      layers: s.layers,
      risk_tier: classification.tier,
      risk_article: classification.article,
      base_model: s.base_model,
      embedding_model: s.embedding_model,
      vector_db: s.vector_db,
      orchestration_framework: s.orchestration_framework,
      third_party_plugins: s.third_party_plugins,
      vendor_name: s.vendor_name,
      vendor_assessment_status: s.vendor_assessment_status,
      vendor_last_audit: s.vendor_last_audit,
      maturity_score: 'ml1',
      fria_opted_in: s.fria_opted_in,
    })
    .select('id')
    .single()

  if (sysError || !system) throw new Error(sysError?.message ?? 'Failed to create demo system')

  // Seed evidence — generate from COMPASS_CONTROLS, apply checked/date overrides from seed
  const checkedIds = new Set(seed.evidenceChecked ?? [])
  const dateLookup: Record<string, string> = {}
  for (const d of seed.evidenceDates ?? []) {
    dateLookup[d.control_id] = d.last_tested
  }

  const evidenceRows = COMPASS_CONTROLS
    .filter(c => s.layers.includes(c.layer))
    .map(c => ({
      system_id: system.id,
      constituent: c.constituent,
      layer: c.layer,
      control_id: c.id,
      evidence_type: c.evidenceType,
      label: c.label,
      checked: checkedIds.has(c.id),
      retest_frequency: c.retestFrequency ?? null,
      owasp_ref: c.owaspRef ?? null,
      thesis_ref: c.thesisRef,
      last_tested: dateLookup[c.id] ?? null,
    }))

  if (evidenceRows.length > 0) {
    const { error: evError } = await supabase.from('evidence').insert(evidenceRows)
    if (evError) throw new Error(evError.message)
  }

  // Seed threat model answers if provided
  if (seed.threatModel && seed.threatModel.length > 0) {
    const threatRows = seed.threatModel.map(t => ({
      system_id: system.id,
      question_id: t.question_id,
      answer: t.answer,
      notes: t.notes ?? null,
      air_risk_ref: t.air_risk_ref ?? null,
    }))
    const { error: tmError } = await supabase.from('threat_model').insert(threatRows)
    if (tmError) throw new Error(tmError.message)
  }

  // Seed LexArch compiled articles if provided
  if (seed.lexarchResults && seed.lexarchResults.length > 0) {
    const lexRows = seed.lexarchResults.map(r => ({
      system_id: system.id,
      article_text: r.article_text,
      layer: r.layer,
      constituent: r.constituent,
      control_name: r.control_name,
      eoe_items: r.eoe_items,
      poe_items: r.poe_items,
      maturity_level: r.maturity_level,
      thesis_ref: r.thesis_ref,
      owasp_ref: r.owasp_ref ?? null,
    }))
    const { error: lxError } = await supabase.from('lexarch_results').insert(lexRows)
    if (lxError) throw new Error(lxError.message)
  }

  // Seed FRIA context if provided
  if (seed.friaContext && s.fria_opted_in) {
    const ctx = seed.friaContext
    const { error: friaError } = await supabase.from('fria_context').insert({
      system_id: system.id,
      purpose_description: ctx.purpose_description,
      deployment_context: ctx.deployment_context,
      affected_populations: ctx.affected_populations,
      geographic_scope: ctx.geographic_scope,
      operator_name: ctx.operator_name,
      assessor_name: ctx.assessor_name,
      assessment_date: ctx.assessment_date,
      review_date: ctx.review_date,
      fria_team_composition: ctx.fria_team_composition,
      stakeholder_selection_methodology: ctx.stakeholder_selection_methodology,
    })
    if (friaError) throw new Error(friaError.message)
  }

  // Seed FRIA deployment (Phase 3 + Phase 4) if provided
  if (seed.friaDeployment && s.fria_opted_in) {
    const dep = seed.friaDeployment
    const { error: depError } = await supabase.from('fria_deployment').insert({
      system_id: system.id,
      ...dep,
    })
    if (depError) throw new Error(depError.message)
  }

  // Create version 1 snapshot in new versioned tables (non-blocking — best effort)
  await syncSnapshot(system.id, 'Demo system loaded').catch(() => {})

  // Seed ISO 42001 data if provided — update the snapshot directly
  if (seed.iso42001) {
    try {
      const current = await loadSystem(system.id)
      const snapshot = current.snapshot as unknown as Record<string, unknown>
      await saveSystem(system.id, { ...snapshot, iso42001: seed.iso42001 }, 'ISO 42001 AIMS seeded')
    } catch {
      // Non-blocking — ISO 42001 seed failure should not block system creation
    }
  }

  return system.id
}

export async function exportSystemData(systemId: string): Promise<object> {
  const [
    sysRes,
    evidenceRes,
    threatRes,
    lexarchRes,
    friaCtxRes,
    friaScenRes,
    friaMitRes,
    friaDepRes,
    friaStakRes,
  ] = await Promise.all([
    supabase.from('systems').select('*').eq('id', systemId).single(),
    supabase.from('evidence').select('*').eq('system_id', systemId),
    supabase.from('threat_model').select('*').eq('system_id', systemId),
    supabase.from('lexarch_results').select('*').eq('system_id', systemId),
    supabase.from('fria_context').select('*').eq('system_id', systemId).maybeSingle(),
    supabase.from('fria_scenarios').select('*').eq('system_id', systemId).order('scenario_number'),
    supabase.from('fria_mitigations').select('*').eq('system_id', systemId),
    supabase.from('fria_deployment').select('*').eq('system_id', systemId).maybeSingle(),
    supabase.from('fria_stakeholders').select('*').eq('system_id', systemId),
  ])

  if (!sysRes.data) throw new Error('System not found')

  // Strip auto-generated IDs and timestamps
  function stripIds<T extends Record<string, unknown>>(row: T): Omit<T, 'id' | 'system_id' | 'scenario_id' | 'created_at' | 'updated_at'> {
    const { id, system_id, scenario_id, created_at, updated_at, ...rest } = row as Record<string, unknown>
    void id; void system_id; void scenario_id; void created_at; void updated_at
    return rest as Omit<T, 'id' | 'system_id' | 'scenario_id' | 'created_at' | 'updated_at'>
  }

  const { id, created_at, updated_at, maturity_score, ...sysFields } = sysRes.data as Record<string, unknown>
  void id; void created_at; void updated_at; void maturity_score

  // Build scenario_id → scenario_number map for mitigation re-linking on import
  const scenarios = (friaScenRes.data ?? []) as Array<Record<string, unknown>>
  const scenarioNumberMap: Record<string, number> = {}
  for (const sc of scenarios) {
    if (sc.id && sc.scenario_number != null) {
      scenarioNumberMap[String(sc.id)] = sc.scenario_number as number
    }
  }

  // Export mitigations with _scenario_number so they can be re-linked on import
  const mitigations = (friaMitRes.data ?? []).map(r => {
    const row = r as Record<string, unknown>
    const { id: _id, system_id: _sid, scenario_id, created_at: _ca, updated_at: _ua, ...rest } = row
    void _id; void _sid; void _ca; void _ua
    return {
      ...rest,
      _scenario_number: scenario_id != null ? (scenarioNumberMap[String(scenario_id)] ?? null) : null,
    }
  })

  return {
    _compass_version: 'COMPASS OS v2',
    _exported_at: new Date().toISOString(),
    system: sysFields,
    evidence: (evidenceRes.data ?? []).map(stripIds),
    threat_model: (threatRes.data ?? []).map(stripIds),
    lexarch_results: (lexarchRes.data ?? []).map(stripIds),
    fria_context: friaCtxRes.data ? stripIds(friaCtxRes.data as Record<string, unknown>) : null,
    fria_scenarios: scenarios.map(stripIds),
    fria_mitigations: mitigations,
    fria_deployment: friaDepRes.data ? stripIds(friaDepRes.data as Record<string, unknown>) : null,
    fria_stakeholders: (friaStakRes.data ?? []).map(stripIds),
  }
}

export async function importSystemData(payload: Record<string, unknown>): Promise<string> {
  const sysData = payload.system as Record<string, unknown>
  if (!sysData?.name) throw new Error('Invalid import file: missing system data')

  // Create the system
  const { data: system, error: sysError } = await supabase
    .from('systems')
    .insert({
      ...sysData,
      name: `${sysData.name} (imported)`,
      maturity_score: 'ml1',
    })
    .select('id')
    .single()

  if (sysError || !system) throw new Error(sysError?.message ?? 'Failed to import system')

  const sid = system.id

  try {
    // Evidence
    const evidence = (payload.evidence as Record<string, unknown>[] | null) ?? []
    if (evidence.length > 0) {
      const { error } = await supabase.from('evidence').insert(evidence.map(r => ({ ...r, system_id: sid })))
      if (error) throw new Error(`Evidence import failed: ${error.message}`)
    }

    // Threat model
    const threatModel = (payload.threat_model as Record<string, unknown>[] | null) ?? []
    if (threatModel.length > 0) {
      const { error } = await supabase.from('threat_model').insert(threatModel.map(r => ({ ...r, system_id: sid })))
      if (error) throw new Error(`Threat model import failed: ${error.message}`)
    }

    // LexArch results
    const lexarchResults = (payload.lexarch_results as Record<string, unknown>[] | null) ?? []
    if (lexarchResults.length > 0) {
      const { error } = await supabase.from('lexarch_results').insert(lexarchResults.map(r => ({ ...r, system_id: sid })))
      if (error) throw new Error(`LexArch import failed: ${error.message}`)
    }

    // FRIA context
    const friaCtx = payload.fria_context as Record<string, unknown> | null
    if (friaCtx) {
      const { error } = await supabase.from('fria_context').insert({ ...friaCtx, system_id: sid })
      if (error) throw new Error(`FRIA context import failed: ${error.message}`)
    }

    // FRIA scenarios — capture new IDs to remap mitigations
    const scenarioNumberToNewId: Record<number, string> = {}
    const friaScenarios = (payload.fria_scenarios as Record<string, unknown>[] | null) ?? []
    if (friaScenarios.length > 0) {
      const { data: insertedScenarios, error } = await supabase
        .from('fria_scenarios')
        .insert(friaScenarios.map(r => ({ ...r, system_id: sid })))
        .select('id, scenario_number')
      if (error) throw new Error(`FRIA scenarios import failed: ${error.message}`)
      for (const sc of insertedScenarios ?? []) {
        if (sc.scenario_number != null) {
          scenarioNumberToNewId[sc.scenario_number as number] = sc.id as string
        }
      }
    }

    // FRIA mitigations — re-link scenario_id via _scenario_number
    const friaMitigations = (payload.fria_mitigations as Record<string, unknown>[] | null) ?? []
    if (friaMitigations.length > 0) {
      const rows = friaMitigations.map(r => {
        const { _scenario_number, ...rest } = r
        const newScenarioId =
          _scenario_number != null ? (scenarioNumberToNewId[_scenario_number as number] ?? null) : null
        return { ...rest, system_id: sid, scenario_id: newScenarioId }
      })
      const { error } = await supabase.from('fria_mitigations').insert(rows)
      if (error) throw new Error(`FRIA mitigations import failed: ${error.message}`)
    }

    // FRIA deployment
    const friaDeployment = payload.fria_deployment as Record<string, unknown> | null
    if (friaDeployment) {
      const { error } = await supabase.from('fria_deployment').insert({ ...friaDeployment, system_id: sid })
      if (error) throw new Error(`FRIA deployment import failed: ${error.message}`)
    }

    // FRIA stakeholders
    const friaStakeholders = (payload.fria_stakeholders as Record<string, unknown>[] | null) ?? []
    if (friaStakeholders.length > 0) {
      const { error } = await supabase.from('fria_stakeholders').insert(friaStakeholders.map(r => ({ ...r, system_id: sid })))
      if (error) throw new Error(`FRIA stakeholders import failed: ${error.message}`)
    }
  } catch (err) {
    // Atomic cleanup — delete the system (cascades to all related tables)
    await supabase.from('systems').delete().eq('id', sid)
    throw err
  }

  return sid
}
