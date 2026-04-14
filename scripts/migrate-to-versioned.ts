import { createClient } from '@supabase/supabase-js'
import * as dotenv from 'dotenv'
import * as path from 'path'

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') })

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

const SCHEMA_VERSION = '1.0'

async function migrate() {
  console.log('Starting migration to versioned schema...\n')

  const { data: systems, error } = await supabase
    .from('systems')
    .select('*')
    .order('created_at', { ascending: true })

  if (error) throw error
  console.log(`Found ${systems.length} systems to migrate\n`)

  let migrated = 0
  let skipped = 0

  for (const system of systems) {
    console.log(`→ Migrating: ${system.name} (${system.id})`)

    const [
      { data: evidence },
      { data: threatModel },
      { data: lexarch },
      { data: friaContext },
      { data: friaScenarios },
      { data: friaDeployment },
      { data: friaStakeholders },
    ] = await Promise.all([
      supabase.from('evidence').select('*').eq('system_id', system.id),
      supabase.from('threat_model').select('*').eq('system_id', system.id),
      supabase.from('lexarch_results').select('*').eq('system_id', system.id).order('created_at'),
      supabase.from('fria_context').select('*').eq('system_id', system.id).maybeSingle(),
      supabase.from('fria_scenarios').select('*').eq('system_id', system.id).order('scenario_number').order('created_at'),
      supabase.from('fria_deployment').select('*').eq('system_id', system.id).maybeSingle(),
      supabase.from('fria_stakeholders').select('*').eq('system_id', system.id).order('created_at'),
    ])

    // Fetch mitigations for all scenarios
    const allMitigations: Record<string, unknown>[] = []
    if (friaScenarios && friaScenarios.length > 0) {
      const ids = friaScenarios.map(s => s.id)
      const { data: mits } = await supabase
        .from('fria_mitigations')
        .select('*')
        .in('scenario_id', ids)
      if (mits) allMitigations.push(...mits)
    }

    const snapshot = {
      schema_version: SCHEMA_VERSION,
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
      threat_model: (threatModel ?? []).map(row => ({
        question_id: row.question_id,
        answer: row.answer ?? null,
        notes: row.notes ?? null,
      })),
      evidence: (evidence ?? []).map(row => ({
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
      lexarch_results: (lexarch ?? []).map(row => ({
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
        scenarios: (friaScenarios ?? []).map(scenario => ({
          ...scenario,
          mitigations: allMitigations
            .filter(m => m.scenario_id === scenario.id)
            .map(m => ({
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
    }

    // Insert into ai_systems preserving original UUID
    const { error: sysErr } = await supabase
      .from('ai_systems')
      .insert({
        id: system.id,
        name: system.name,
        created_at: system.created_at,
        created_by: 'migration',
      })

    if (sysErr) {
      if (sysErr.code === '23505') {
        console.log(`  ↷ Already migrated — skipping\n`)
        skipped++
        continue
      }
      throw sysErr
    }

    // Insert version 1
    const { error: verErr } = await supabase
      .from('ai_system_versions')
      .insert({
        ai_system_id: system.id,
        version_number: 1,
        schema_version: SCHEMA_VERSION,
        status: 'published',
        created_at: system.created_at,
        created_by: 'migration',
        change_reason: 'Migrated from legacy schema',
        snapshot,
      })

    if (verErr) throw verErr

    const evidenceCount = evidence?.length ?? 0
    const threatCount = threatModel?.length ?? 0
    const lexarchCount = lexarch?.length ?? 0
    console.log(`  ✓ Version 1 created (evidence: ${evidenceCount}, threat: ${threatCount}, lexarch: ${lexarchCount})\n`)
    migrated++
  }

  console.log('─'.repeat(50))
  console.log(`Migration complete: ${migrated} migrated, ${skipped} skipped`)
  console.log('\nNext steps:')
  console.log('  1. Check Supabase dashboard: ai_systems and ai_system_versions tables')
  console.log('  2. Verify LoanDecide v2 snapshot in the dashboard')
  console.log('  3. npm run build')
  console.log('  4. vercel --prod --yes')
}

migrate().catch(err => {
  console.error('Migration failed:', err)
  process.exit(1)
})
