'use client'

import { useMemo, useState, useTransition } from 'react'
import { FUNDAMENTAL_RIGHTS } from '@/lib/data/fundamental-rights'
import {
  LIKELIHOOD_OPTIONS,
  INTERFERENCE_OPTIONS,
  SCOPE_OPTIONS,
  GRAVITY_OPTIONS,
  IRREVERSIBILITY_OPTIONS,
  POWER_IMBALANCE_OPTIONS,
  SCENARIO_LABEL_OPTIONS,
  MITIGATION_TYPES,
  MITIGATION_STATUS,
  RESIDUAL_RISK_OPTIONS,
  MONITORING_FREQUENCY_OPTIONS,
  MONITORING_MEASURE_FREQUENCY_OPTIONS,
  GOVERNANCE_FREQUENCY_OPTIONS,
  FRIA_REVIEW_CYCLE_OPTIONS,
  RESIDUAL_RISK_OVERALL_OPTIONS,
  STAKEHOLDER_CATEGORIES,
  type MonitoringMeasure,
  DEPLOYMENT_RECOMMENDATIONS,
  calculateFRIAPriority,
  RISK_LEVEL_STYLES,
  type RiskLevel,
  type FRIAContext,
  type FRIAScenario,
  type FRIAMitigation,
  type FRIADeployment,
  type FRIAStakeholder,
} from '@/lib/data/fria-utils'
import {
  saveContext,
  saveScenarioGroup,
  deleteScenarioGroup,
  saveMitigation,
  deleteMitigation,
  saveDeployment,
  saveStakeholder,
  deleteStakeholder,
} from '@/actions/fria'

type Tab = 'context' | 'scenarios' | 'deployment' | 'monitoring' | 'stakeholders'

interface Props {
  systemId: string
  initialContext: FRIAContext | null
  initialScenarios: FRIAScenario[]
  initialMitigations: FRIAMitigation[]
  initialDeployment: FRIADeployment | null
  initialStakeholders: FRIAStakeholder[]
}

interface DraftRight {
  rightId: string
}

interface DraftMitigation {
  mitigation_type: string
  description: string
  status: string
  residual_risk: string
  effectiveness_justification: string
}

const TAB_LABELS: { id: Tab; label: string }[] = [
  { id: 'context', label: 'Phase 1 — Context' },
  { id: 'scenarios', label: 'Phase 2 — Impact' },
  { id: 'deployment', label: 'Phase 3 — Decision' },
  { id: 'monitoring', label: 'Phase 4 — Monitoring' },
  { id: 'stakeholders', label: 'Phase 5 — Stakeholders' },
]

// Tooltip component
function Tip({ text }: { text: string }) {
  const [show, setShow] = useState(false)
  return (
    <span className="relative inline-block ml-1">
      <button
        type="button"
        onMouseEnter={() => setShow(true)}
        onMouseLeave={() => setShow(false)}
        className="text-gray-600 hover:text-gray-400 text-[10px] leading-none"
      >
        ⓘ
      </button>
      {show && (
        <span className="absolute z-50 bottom-full left-0 mb-1 w-56 p-2 bg-gray-800 border border-gray-700 rounded text-[10px] text-gray-300 leading-relaxed">
          {text}
        </span>
      )}
    </span>
  )
}

// Group scenarios by scenario_number for display
function buildGroups(scenarios: FRIAScenario[]): FRIAScenario[][] {
  const groups = new Map<string, FRIAScenario[]>()
  for (const s of scenarios) {
    const key = s.scenario_number != null ? `sn-${s.scenario_number}` : `id-${s.id}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(s)
  }
  return Array.from(groups.values())
}

function getGroupPriority(group: FRIAScenario[]): RiskLevel {
  const order: RiskLevel[] = ['low', 'medium', 'high', 'critical']
  return group.reduce<RiskLevel>((max, s) => {
    const p = calculateFRIAPriority(
      s.interference_level,
      s.scope,
      s.gravity_of_impact ?? 'medium',
      s.irreversibility ?? 'medium',
      s.power_imbalance ?? 'medium',
    )
    return order.indexOf(p) > order.indexOf(max) ? p : max
  }, 'low')
}

export function FriaClient({
  systemId,
  initialContext,
  initialScenarios,
  initialMitigations,
  initialDeployment,
  initialStakeholders,
}: Props) {
  const [tab, setTab] = useState<Tab>('context')
  const [context, setContext] = useState<Partial<FRIAContext>>(initialContext ?? {})
  const [scenarios, setScenarios] = useState<FRIAScenario[]>(initialScenarios)
  const [mitigations, setMitigations] = useState<FRIAMitigation[]>(initialMitigations)
  const [deployment, setDeployment] = useState<Partial<FRIADeployment>>(initialDeployment ?? {})
  const [stakeholders, setStakeholders] = useState<FRIAStakeholder[]>(initialStakeholders)

  const [saved, setSaved] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  function flash(msg: string) {
    setSaved(msg)
    setTimeout(() => setSaved(null), 2500)
  }
  function handleError(e: unknown) {
    setError(e instanceof Error ? e.message : 'An error occurred')
    setTimeout(() => setError(null), 4000)
  }

  // ─── Context tab ──────────────────────────────────────────────────────────────

  function saveContextData() {
    startTransition(async () => {
      try {
        await saveContext({ ...context, system_id: systemId } as FRIAContext)
        flash('Context saved')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Scenario groups ──────────────────────────────────────────────────────────

  const scenarioGroups = useMemo(() => buildGroups(scenarios), [scenarios])

  // ─── New scenario form state ───────────────────────────────────────────────────

  const [showScenarioForm, setShowScenarioForm] = useState(false)
  // Rights
  const [formRights, setFormRights] = useState<DraftRight[]>([{ rightId: '' }])
  // Art. 27 / ECNL fields
  const [formAffectedGroup, setFormAffectedGroup] = useState('')
  const [formDrivingFactors, setFormDrivingFactors] = useState('')
  const [formScenarioLabel, setFormScenarioLabel] = useState('typical')
  // Core scenario fields
  const [formDesc, setFormDesc] = useState('')
  const [formLikelihood, setFormLikelihood] = useState('possible')
  // 5-parameter severity
  const [formInterference, setFormInterference] = useState('minor')
  const [formScope, setFormScope] = useState('individual')
  const [formGravity, setFormGravity] = useState('medium')
  const [formIrreversibility, setFormIrreversibility] = useState('medium')
  const [formPowerImbalance, setFormPowerImbalance] = useState('medium')
  // Justification
  const [formJustification, setFormJustification] = useState('')
  // Inline mitigations
  const [formMits, setFormMits] = useState<DraftMitigation[]>([])

  function openNewScenario() {
    setFormRights([{ rightId: '' }])
    setFormAffectedGroup('')
    setFormDrivingFactors('')
    setFormScenarioLabel('typical')
    setFormDesc('')
    setFormLikelihood('possible')
    setFormInterference('minor')
    setFormScope('individual')
    setFormGravity('medium')
    setFormIrreversibility('medium')
    setFormPowerImbalance('medium')
    setFormJustification('')
    setFormMits([])
    setShowScenarioForm(true)
  }

  // Multi-right helpers
  function addFormRight() {
    if (formRights.length >= 5) return
    setFormRights(r => [...r, { rightId: '' }])
  }
  function removeFormRight(idx: number) {
    setFormRights(r => r.filter((_, i) => i !== idx))
  }
  function setFormRight(idx: number, rightId: string) {
    setFormRights(r => r.map((row, i) => i === idx ? { rightId } : row))
  }

  // Mitigation helpers
  function addFormMit() {
    setFormMits(m => [...m, { mitigation_type: 'organisational', description: '', status: 'planned', residual_risk: 'medium', effectiveness_justification: '' }])
  }
  function removeFormMit(idx: number) {
    setFormMits(m => m.filter((_, i) => i !== idx))
  }
  function updateFormMit(idx: number, key: keyof DraftMitigation, val: string) {
    setFormMits(m => m.map((row, i) => i === idx ? { ...row, [key]: val } : row))
  }

  // Computed priority (live, from 5 params)
  const computedPriority = calculateFRIAPriority(
    formInterference, formScope, formGravity, formIrreversibility, formPowerImbalance,
  )

  function submitScenario() {
    const validRights = formRights.filter(r => r.rightId)
    if (!formDesc.trim() || validRights.length === 0) return

    const rights = validRights.map(r => {
      const right = FUNDAMENTAL_RIGHTS.find(fr => fr.id === r.rightId)!
      return { rightId: right.id, rightName: `${right.article} — ${right.name}`, absoluteRight: right.absolute }
    })

    startTransition(async () => {
      try {
        const result = await saveScenarioGroup(
          systemId,
          {
            scenario_description: formDesc,
            likelihood: formLikelihood,
            interference_level: formInterference,
            scope: formScope,
            justification: formJustification,
            priority_level: computedPriority,
            affected_group: formAffectedGroup,
            driving_factors: formDrivingFactors,
            scenario_label: formScenarioLabel,
            gravity_of_impact: formGravity,
            irreversibility: formIrreversibility,
            power_imbalance: formPowerImbalance,
          },
          rights,
          formMits,
        )
        setScenarios(prev => [...prev, ...result.scenarios])
        if (result.newMitigations.length > 0) {
          setMitigations(prev => [...prev, ...result.newMitigations])
        }
        setShowScenarioForm(false)
        flash('Scenario saved')
      } catch (e) { handleError(e) }
    })
  }

  function handleDeleteGroup(group: FRIAScenario[]) {
    const first = group[0]
    const allIds = group.map(s => s.id!)
    startTransition(async () => {
      try {
        await deleteScenarioGroup(systemId, first.scenario_number ?? null, first.id!)
        setScenarios(prev => prev.filter(s => !allIds.includes(s.id!)))
        setMitigations(prev => prev.filter(m => !allIds.includes(m.scenario_id)))
        flash('Scenario deleted')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Post-save mitigation add (on scenario cards) ─────────────────────────────

  const [showMitigationForm, setShowMitigationForm] = useState<string | null>(null)
  const [editingMitigation, setEditingMitigation] = useState<Partial<FRIAMitigation> | null>(null)

  function openNewMitigation(scenarioId: string) {
    setEditingMitigation({ system_id: systemId, scenario_id: scenarioId, mitigation_type: 'organisational', status: 'planned' })
    setShowMitigationForm(scenarioId)
  }

  function submitMitigation() {
    if (!editingMitigation?.description) return
    startTransition(async () => {
      try {
        const id = await saveMitigation(editingMitigation as FRIAMitigation)
        setMitigations(prev => {
          const existing = prev.find(m => m.id === id)
          if (existing) return prev.map(m => m.id === id ? { ...editingMitigation, id } as FRIAMitigation : m)
          return [...prev, { ...editingMitigation, id } as FRIAMitigation]
        })
        setShowMitigationForm(null)
        setEditingMitigation(null)
        flash('Mitigation saved')
      } catch (e) { handleError(e) }
    })
  }

  function handleDeleteMitigation(mitigationId: string) {
    startTransition(async () => {
      try {
        await deleteMitigation(mitigationId)
        setMitigations(prev => prev.filter(m => m.id !== mitigationId))
        flash('Mitigation removed')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Phase 4 monitoring measures state ───────────────────────────────────────

  const [monitoringMeasures, setMonitoringMeasures] = useState<MonitoringMeasure[]>(
    Array.isArray(initialDeployment?.monitoring_measures)
      ? (initialDeployment.monitoring_measures as MonitoringMeasure[])
      : []
  )
  const [showMonitoringMeasureForm, setShowMonitoringMeasureForm] = useState(false)
  const [editingMonitoringMeasure, setEditingMonitoringMeasure] = useState<Partial<MonitoringMeasure> | null>(null)
  const [editingMonitoringIdx, setEditingMonitoringIdx] = useState<number | null>(null)

  function openNewMonitoringMeasure() {
    setEditingMonitoringMeasure({ area: '', what_monitored: '', method: '', frequency: 'quarterly', responsible_roles: '', trigger_for_action: '', actions: '' })
    setEditingMonitoringIdx(null)
    setShowMonitoringMeasureForm(true)
  }

  function openEditMonitoringMeasure(idx: number) {
    setEditingMonitoringMeasure({ ...monitoringMeasures[idx] })
    setEditingMonitoringIdx(idx)
    setShowMonitoringMeasureForm(true)
  }

  function submitMonitoringMeasure() {
    if (!editingMonitoringMeasure?.area || !editingMonitoringMeasure?.what_monitored) return
    if (editingMonitoringIdx !== null) {
      setMonitoringMeasures(m => m.map((item, i) => i === editingMonitoringIdx ? editingMonitoringMeasure as MonitoringMeasure : item))
    } else {
      setMonitoringMeasures(m => [...m, editingMonitoringMeasure as MonitoringMeasure])
    }
    setShowMonitoringMeasureForm(false)
    setEditingMonitoringMeasure(null)
    setEditingMonitoringIdx(null)
  }

  function removeMonitoringMeasure(idx: number) {
    setMonitoringMeasures(m => m.filter((_, i) => i !== idx))
  }

  function savePhase4() {
    startTransition(async () => {
      try {
        await saveDeployment({ ...deployment, system_id: systemId, monitoring_measures: monitoringMeasures } as FRIADeployment)
        flash('Phase 4 saved')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Deployment tab ───────────────────────────────────────────────────────────

  function saveDeploymentData() {
    startTransition(async () => {
      try {
        await saveDeployment({ ...deployment, system_id: systemId } as FRIADeployment)
        flash('Deployment decision saved')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Stakeholders tab ─────────────────────────────────────────────────────────

  const [showStakeholderForm, setShowStakeholderForm] = useState(false)
  const [editingStakeholder, setEditingStakeholder] = useState<Partial<FRIAStakeholder> | null>(null)

  function openNewStakeholder() {
    setEditingStakeholder({ system_id: systemId, category: 'affected_persons' })
    setShowStakeholderForm(true)
  }

  function submitStakeholder() {
    if (!editingStakeholder?.name || !editingStakeholder.category) return
    startTransition(async () => {
      try {
        const id = await saveStakeholder(editingStakeholder as FRIAStakeholder)
        setStakeholders(prev => {
          const existing = prev.find(s => s.id === id)
          if (existing) return prev.map(s => s.id === id ? { ...editingStakeholder, id } as FRIAStakeholder : s)
          return [...prev, { ...editingStakeholder, id } as FRIAStakeholder]
        })
        setShowStakeholderForm(false)
        setEditingStakeholder(null)
        flash('Stakeholder saved')
      } catch (e) { handleError(e) }
    })
  }

  function handleDeleteStakeholder(stakeholderId: string) {
    startTransition(async () => {
      try {
        await deleteStakeholder(stakeholderId)
        setStakeholders(prev => prev.filter(s => s.id !== stakeholderId))
        flash('Stakeholder removed')
      } catch (e) { handleError(e) }
    })
  }

  // ─── Summary counts ───────────────────────────────────────────────────────────

  const criticalCount = scenarioGroups.filter(g => getGroupPriority(g) === 'critical').length
  const highCount = scenarioGroups.filter(g => getGroupPriority(g) === 'high').length
  const phase4Complete = monitoringMeasures.length >= 1 && !!deployment.residual_risk_overall

  // ─── Render ───────────────────────────────────────────────────────────────────

  return (
    <div>
      {saved && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2 bg-green-500/20 border border-green-500/40 text-green-400 text-sm rounded-lg">
          {saved}
        </div>
      )}
      {error && (
        <div className="fixed top-4 right-4 z-50 px-4 py-2 bg-red-500/20 border border-red-500/40 text-red-400 text-sm rounded-lg">
          {error}
        </div>
      )}

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {[
          { label: 'Scenarios', value: scenarioGroups.length.toString() },
          { label: 'Critical risks', value: criticalCount.toString() },
          { label: 'High risks', value: highCount.toString() },
          { label: 'Mitigations', value: mitigations.length.toString() },
        ].map(({ label, value }) => (
          <div key={label} className="bg-gray-900 border border-gray-800 rounded-lg p-3">
            <div className="text-xs text-gray-500 mb-0.5">{label}</div>
            <div className="text-sm font-medium text-white">{value}</div>
          </div>
        ))}
        <div className={`border rounded-lg p-3 ${phase4Complete ? 'bg-green-500/5 border-green-500/30' : 'bg-amber-500/5 border-amber-500/30'}`}>
          <div className="text-xs text-gray-500 mb-0.5">Phase 4</div>
          <div className={`text-xs font-medium ${phase4Complete ? 'text-green-400' : 'text-amber-400'}`}>
            {phase4Complete ? 'Complete' : 'Pending'}
          </div>
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex gap-1 mb-6 flex-wrap">
        {TAB_LABELS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2 text-sm rounded-lg transition-colors ${
              tab === t.id
                ? 'bg-rose-500/15 border border-rose-500/40 text-rose-300'
                : 'text-gray-400 hover:text-white hover:bg-gray-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Phase 1: Context ───────────────────────────────────────────────────── */}
      {tab === 'context' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white mb-1">Phase 1 — Context Setting</h2>
            <p className="text-xs text-gray-500">Define the system purpose, affected populations, and assessment ownership.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1">Purpose description (in plain language)</label>
              <textarea rows={3} value={context.purpose_description ?? ''} onChange={e => setContext(c => ({ ...c, purpose_description: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none"
                placeholder="Describe what the system does and how it is used in plain language" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1">Deployment context</label>
              <textarea rows={2} value={context.deployment_context ?? ''} onChange={e => setContext(c => ({ ...c, deployment_context: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none"
                placeholder="Where and how will it be deployed? Who are the operators?" />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs text-gray-400 mb-1">Affected populations</label>
              <textarea rows={2} value={context.affected_populations ?? ''} onChange={e => setContext(c => ({ ...c, affected_populations: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none"
                placeholder="Who will be subject to or affected by the system's outputs?" />
            </div>
            {[
              { key: 'geographic_scope' as const, label: 'Geographic scope', placeholder: 'e.g. EU-wide, Germany, pilot in 3 cities' },
              { key: 'operator_name' as const, label: 'Deploying organisation', placeholder: 'Legal entity name' },
              { key: 'assessor_name' as const, label: 'FRIA assessor', placeholder: 'Name and role' },
              { key: 'assessment_date' as const, label: 'Assessment date', placeholder: '', type: 'date' },
              { key: 'review_date' as const, label: 'Next review date', placeholder: '', type: 'date' },
            ].map(({ key, label, placeholder, type }) => (
              <div key={key}>
                <label className="block text-xs text-gray-400 mb-1">{label}</label>
                <input type={type ?? 'text'} value={(context[key] as string) ?? ''} onChange={e => setContext(c => ({ ...c, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
              </div>
            ))}
          </div>
          <div className="border-t border-gray-800 pt-4 space-y-4">
            <div>
              <label className="block text-xs text-gray-400 mb-1">
                FRIA team composition
                <span className="ml-1 text-gray-600 font-normal text-[10px]">ECNL/DIHR — multidisciplinary team required</span>
              </label>
              <textarea rows={3} value={context.fria_team_composition ?? ''} onChange={e => setContext(c => ({ ...c, fria_team_composition: e.target.value }))}
                placeholder="List team members and roles: e.g. Legal counsel (fundamental rights expertise), Data protection officer, ML engineer, Risk manager, External ethics consultant"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Stakeholder selection methodology</label>
              <textarea rows={2} value={context.stakeholder_selection_methodology ?? ''} onChange={e => setContext(c => ({ ...c, stakeholder_selection_methodology: e.target.value }))}
                placeholder="Explain how stakeholders were identified and selected: criteria used, whether engagement was iterative, how their input influenced the assessment"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
          </div>
          <button onClick={saveContextData} className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-sm font-medium rounded-lg transition-colors">
            Save context
          </button>
        </div>
      )}

      {/* ── Phase 2: Impact Assessment ─────────────────────────────────────────── */}
      {tab === 'scenarios' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Phase 2 — Impact Assessment</h2>
              <p className="text-xs text-gray-500 mt-0.5">Map rights to interference scenarios. Priority computed from ECNL/DIHR 5-parameter formula.</p>
            </div>
            {!showScenarioForm && (
              <button onClick={openNewScenario}
                className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white text-sm rounded-lg transition-colors">
                + Add scenario
              </button>
            )}
          </div>

          {/* New scenario form */}
          {showScenarioForm && (
            <div className="p-5 bg-gray-900 border border-rose-500/30 rounded-xl space-y-5">
              <h3 className="text-sm font-medium text-white">New impact scenario</h3>

              {/* ── 1. Fundamental right(s) ── */}
              <div className="space-y-2">
                <div>
                  <label className="block text-xs text-gray-400">
                    Fundamental right(s) <span className="text-red-400">*</span>
                    <span className="ml-2 text-gray-600 font-normal">up to 5</span>
                  </label>
                  <p className="text-[10px] text-gray-600 mt-0.5">
                    Commonly assessed together: Art. 7 + Art. 8 &nbsp;·&nbsp; Art. 20 + Art. 21 &nbsp;·&nbsp; Art. 41 + Art. 47
                  </p>
                </div>
                {formRights.map((row, idx) => {
                  const right = FUNDAMENTAL_RIGHTS.find(r => r.id === row.rightId)
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex gap-2 items-center">
                        <select value={row.rightId} onChange={e => setFormRight(idx, e.target.value)}
                          className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                          <option value="">Select right...</option>
                          {['dignity', 'freedoms', 'equality', 'solidarity', 'citizens', 'justice'].map(cat => (
                            <optgroup key={cat} label={cat.charAt(0).toUpperCase() + cat.slice(1)}>
                              {FUNDAMENTAL_RIGHTS.filter(r => r.category === cat).map(r => (
                                <option key={r.id} value={r.id}>{r.article} — {r.name}</option>
                              ))}
                            </optgroup>
                          ))}
                        </select>
                        {formRights.length > 1 && (
                          <button onClick={() => removeFormRight(idx)} className="text-gray-600 hover:text-red-400 text-sm px-1">×</button>
                        )}
                      </div>
                      {right && (
                        <div className="pl-1 space-y-1">
                          <p className="text-[10px] text-gray-500">{right.aiRelevance}</p>
                          {right.absolute && (
                            <p className="text-[10px] text-red-400 font-medium">Absolute right — no interference permissible</p>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
                {formRights.length < 5 && (
                  <button onClick={addFormRight} className="text-xs text-rose-400 hover:text-rose-300 transition-colors">
                    + Add another right
                  </button>
                )}
              </div>

              {/* ── 2. Affected groups (Art. 27(1)(c)) ── */}
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Who is affected? <span className="text-red-400">*</span>
                  <span className="ml-1 text-gray-600 font-normal text-[10px]">Art. 27(1)(c) AI Act</span>
                </label>
                <textarea rows={2} value={formAffectedGroup} onChange={e => setFormAffectedGroup(e.target.value)}
                  placeholder="List the groups or persons negatively impacted (e.g. low-income applicants, ethnic minorities, persons with non-standard employment)"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>

              {/* ── 3. Driving factors ── */}
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  What causes this impact?
                  <span className="ml-1 text-gray-600 font-normal text-[10px]">ECNL/DIHR template Step 1, col. C</span>
                </label>
                <textarea rows={2} value={formDrivingFactors} onChange={e => setFormDrivingFactors(e.target.value)}
                  placeholder="Root causes — e.g. biased training data, model design limitations, context of application, interaction with other systems"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>

              {/* ── 4. Scenario type ── */}
              <div>
                <label className="block text-xs text-gray-400 mb-2">
                  Scenario type
                  <span className="ml-1 text-gray-600 font-normal text-[10px]">ECNL/DIHR guide p.13</span>
                </label>
                <div className="flex gap-2">
                  {SCENARIO_LABEL_OPTIONS.map(opt => (
                    <label key={opt.value}
                      className={`flex-1 flex items-start gap-2 p-3 rounded-lg border cursor-pointer transition-colors ${
                        formScenarioLabel === opt.value
                          ? 'border-rose-500/40 bg-rose-500/10'
                          : 'border-gray-700 hover:border-gray-600'
                      }`}>
                      <input type="radio" name="scenario_label" value={opt.value} checked={formScenarioLabel === opt.value}
                        onChange={() => setFormScenarioLabel(opt.value)} className="mt-0.5 accent-rose-500" />
                      <div>
                        <div className="text-xs font-medium text-white">{opt.label}</div>
                        <div className="text-[10px] text-gray-500">{opt.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* ── 5. Scenario description ── */}
              <div>
                <label className="block text-xs text-gray-400 mb-1">
                  Scenario description <span className="text-red-400">*</span>
                </label>
                <textarea rows={3} value={formDesc} onChange={e => setFormDesc(e.target.value)}
                  placeholder="Describe how the AI system could interfere with these rights"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>

              {/* ── 6. Likelihood + Interference + Scope ── */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Likelihood</label>
                  <select value={formLikelihood} onChange={e => setFormLikelihood(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {LIKELIHOOD_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Interference level</label>
                  <select value={formInterference} onChange={e => setFormInterference(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {INTERFERENCE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Scope of impact</label>
                  <select value={formScope} onChange={e => setFormScope(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {SCOPE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>

              {/* ── 7. Gravity + Irreversibility + Power imbalance ── */}
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Gravity of impact
                    <Tip text="Seriousness of harm: High = physical or severe psychological harm; Medium = material or moderate psychological harm; Low = limited or reversible harm" />
                  </label>
                  <select value={formGravity} onChange={e => setFormGravity(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {GRAVITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Irreversibility
                    <Tip text="How difficult is it to restore the affected person to their prior situation? High = permanent or very difficult to reverse" />
                  </label>
                  <select value={formIrreversibility} onChange={e => setFormIrreversibility(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {IRREVERSIBILITY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">
                    Power imbalance
                    <Tip text="Difference in status between deployer and affected person. High = e.g. state authority vs welfare recipient, bank vs loan applicant with limited alternatives" />
                  </label>
                  <select value={formPowerImbalance} onChange={e => setFormPowerImbalance(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {POWER_IMBALANCE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                </div>
              </div>

              {/* Live priority badge */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-gray-500">Computed priority (ECNL/DIHR formula):</span>
                <span className={`px-2 py-0.5 rounded-full border text-xs font-medium ${RISK_LEVEL_STYLES[computedPriority]}`}>
                  {computedPriority.toUpperCase()}
                </span>
              </div>

              {/* ── 8. Justification ── */}
              <div>
                <label className="block text-xs text-gray-400 mb-1">Justification / evidence</label>
                <textarea rows={2} value={formJustification} onChange={e => setFormJustification(e.target.value)}
                  placeholder="Why is this interference level justified or unjustified?"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>

              {/* ── 9. Inline mitigation measures ── */}
              <div className="border-t border-gray-800 pt-4">
                <div className="flex items-center justify-between mb-1">
                  <div>
                    <span className="text-xs font-medium text-gray-300">Mitigation measures</span>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                      Add measures to prevent or reduce this impact — required under Art. 27(1)(f)
                    </p>
                  </div>
                  <button onClick={addFormMit}
                    className="px-2.5 py-1 border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 text-xs rounded-lg transition-colors">
                    + Add mitigation
                  </button>
                </div>

                {formMits.length === 0 && (
                  <p className="text-[10px] text-gray-600 mt-2">No mitigations added — you can add them now or after saving.</p>
                )}

                {formMits.map((m, idx) => (
                  <div key={idx} className="mt-2 p-3 bg-gray-800/50 rounded-lg space-y-2">
                    <div className="flex gap-2 items-center">
                      <select value={m.mitigation_type} onChange={e => updateFormMit(idx, 'mitigation_type', e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                        {MITIGATION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                      <select value={m.status} onChange={e => updateFormMit(idx, 'status', e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                        {MITIGATION_STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                      <button onClick={() => removeFormMit(idx)} className="ml-auto text-gray-600 hover:text-red-400 text-sm">×</button>
                    </div>
                    <input type="text" value={m.description} onChange={e => updateFormMit(idx, 'description', e.target.value)}
                      placeholder="Describe the measure"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none" />
                    <textarea rows={2} value={m.effectiveness_justification} onChange={e => updateFormMit(idx, 'effectiveness_justification', e.target.value)}
                      placeholder="Why this mitigation is effective — explain the mechanism by which this measure reduces the identified risk"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none resize-none" />
                    <div className="flex items-center gap-2">
                      <label className="text-[10px] text-gray-500 whitespace-nowrap">
                        Residual risk after mitigation
                        <Tip text="What level of risk remains after this measure is implemented? Required by ECNL/DIHR FRIA Guide Step 2.4" />
                      </label>
                      <select value={m.residual_risk} onChange={e => updateFormMit(idx, 'residual_risk', e.target.value)}
                        className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                        {RESIDUAL_RISK_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>

              {/* Submit / cancel */}
              <div className="flex gap-2">
                <button onClick={submitScenario}
                  disabled={!formDesc.trim() || formRights.every(r => !r.rightId)}
                  className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm rounded-lg transition-colors">
                  Save scenario
                </button>
                <button onClick={() => setShowScenarioForm(false)} className="px-4 py-2 text-gray-400 hover:text-white text-sm transition-colors">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Empty state */}
          {scenarioGroups.length === 0 && !showScenarioForm && (
            <div className="text-center py-12 text-gray-500 text-sm">
              No scenarios yet — click &quot;Add scenario&quot; to assess a right
            </div>
          )}

          {/* Scenario group cards */}
          {scenarioGroups.map(group => {
            const groupPriority = getGroupPriority(group)
            const first = group[0]
            const groupMitigations = mitigations.filter(m => group.some(s => s.id === m.scenario_id))

            return (
              <div key={first.scenario_number != null ? `sn-${first.scenario_number}` : `id-${first.id}`}
                className={`bg-gray-900 border rounded-xl p-5 ${
                  groupPriority === 'critical' ? 'border-red-500/30' :
                  groupPriority === 'high' ? 'border-orange-500/30' : 'border-gray-800'
                }`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex-1 min-w-0">
                    {/* Rights */}
                    <div className="flex flex-wrap gap-2 mb-2">
                      {group.map(s => (
                        <div key={s.id} className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-white">{s.right_name}</span>
                          {s.absolute_right && (
                            <span className="px-1.5 py-0.5 rounded bg-red-500/10 border border-red-500/30 text-[10px] text-red-400">ABSOLUTE</span>
                          )}
                        </div>
                      ))}
                    </div>
                    {/* Priority + metadata */}
                    <div className="flex items-center gap-2 flex-wrap mb-2">
                      <span className={`px-2 py-0.5 rounded-full border text-[10px] font-medium ${RISK_LEVEL_STYLES[groupPriority]}`}>
                        {groupPriority.toUpperCase()}
                      </span>
                      {first.scenario_label && (
                        <span className="text-[10px] text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">
                          {first.scenario_label === 'worst_case' ? 'Worst case' : 'Typical'}
                        </span>
                      )}
                      <span className="text-xs text-gray-500">
                        {first.scope} · {first.likelihood} · {first.interference_level}
                        {first.gravity_of_impact && ` · gravity: ${first.gravity_of_impact}`}
                      </span>
                    </div>
                    {first.affected_group && (
                      <p className="text-[11px] text-gray-400 mb-1"><span className="text-gray-600">Affected:</span> {first.affected_group}</p>
                    )}
                    <p className="text-xs text-gray-400">{first.scenario_description}</p>
                    {first.justification && (
                      <p className="text-xs text-gray-600 mt-1 italic">{first.justification}</p>
                    )}
                  </div>
                  <button onClick={() => handleDeleteGroup(group)} className="text-xs text-gray-500 hover:text-red-400 transition-colors flex-shrink-0">
                    Delete
                  </button>
                </div>

                {/* Mitigations */}
                <div className="pl-3 border-l border-gray-700 space-y-2">
                  {groupMitigations.map(m => (
                    <div key={m.id} className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <span className="text-xs text-gray-400">{m.mitigation_type} — </span>
                        <span className="text-xs text-white">{m.description}</span>
                        <span className={`ml-2 text-[10px] px-1.5 py-0.5 rounded ${
                          m.status === 'monitored' ? 'bg-green-500/10 text-green-400' :
                          m.status === 'implemented' ? 'bg-blue-500/10 text-blue-400' :
                          'bg-gray-700 text-gray-400'
                        }`}>{m.status}</span>
                      </div>
                      <button onClick={() => handleDeleteMitigation(m.id!)} className="text-[10px] text-gray-600 hover:text-red-400 flex-shrink-0">×</button>
                    </div>
                  ))}

                  {showMitigationForm === first.id && editingMitigation ? (
                    <div className="pt-2 space-y-2">
                      <div className="flex gap-2">
                        <select value={editingMitigation.mitigation_type ?? 'organisational'}
                          onChange={e => setEditingMitigation(m => ({ ...m, mitigation_type: e.target.value }))}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                          {MITIGATION_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                        </select>
                        <select value={editingMitigation.status ?? 'planned'}
                          onChange={e => setEditingMitigation(m => ({ ...m, status: e.target.value }))}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                          {MITIGATION_STATUS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                        </select>
                      </div>
                      <input type="text" value={editingMitigation.description ?? ''}
                        onChange={e => setEditingMitigation(m => ({ ...m, description: e.target.value }))}
                        placeholder="Describe the measure"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none" />
                      <textarea rows={2} value={editingMitigation.effectiveness_justification ?? ''}
                        onChange={e => setEditingMitigation(m => ({ ...m, effectiveness_justification: e.target.value }))}
                        placeholder="Why this mitigation is effective"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none resize-none" />
                      <div className="flex items-center gap-2">
                        <label className="text-[10px] text-gray-500 whitespace-nowrap">
                          Residual risk
                          <Tip text="What level of risk remains after this measure is implemented? Required by ECNL/DIHR FRIA Guide Step 2.4" />
                        </label>
                        <select value={editingMitigation.residual_risk ?? 'medium'}
                          onChange={e => setEditingMitigation(m => ({ ...m, residual_risk: e.target.value }))}
                          className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-white text-xs focus:outline-none">
                          {RESIDUAL_RISK_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={submitMitigation} className="px-3 py-1 bg-rose-600/70 hover:bg-rose-600 text-white text-xs rounded transition-colors">Save</button>
                        <button onClick={() => { setShowMitigationForm(null); setEditingMitigation(null) }} className="text-xs text-gray-500 hover:text-white transition-colors">Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <button onClick={() => openNewMitigation(first.id!)} className="text-xs text-gray-500 hover:text-rose-400 transition-colors">
                      + Add mitigation
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── Phase 3: Deployment Decision ──────────────────────────────────────── */}
      {tab === 'deployment' && (
        <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-white mb-1">Phase 3 — Deployment Decision</h2>
            <p className="text-xs text-gray-500">Record the overall deployment recommendation and conditions.</p>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-2">Deployment recommendation</label>
            <div className="space-y-2">
              {DEPLOYMENT_RECOMMENDATIONS.map(rec => (
                <label key={rec.value}
                  className={`flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    deployment.recommendation === rec.value ? `${rec.style} border-opacity-60` : 'border-gray-700 hover:border-gray-600'
                  }`}>
                  <input type="radio" name="recommendation" value={rec.value}
                    checked={deployment.recommendation === rec.value}
                    onChange={() => setDeployment(d => ({ ...d, recommendation: rec.value }))}
                    className="mt-0.5 accent-rose-500" />
                  <div>
                    <div className="text-sm font-medium text-white">{rec.label}</div>
                    <div className="text-xs text-gray-400">{rec.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Rationale</label>
            <textarea rows={3} value={deployment.rationale ?? ''} onChange={e => setDeployment(d => ({ ...d, rationale: e.target.value }))}
              placeholder="Explain the basis for this recommendation"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
          </div>
          <div>
            <label className="block text-xs text-gray-400 mb-1">Conditions (if any)</label>
            <textarea rows={2} value={deployment.conditions ?? ''} onChange={e => setDeployment(d => ({ ...d, conditions: e.target.value }))}
              placeholder="Conditions that must be met before or during deployment"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
          </div>
          <div className="grid grid-cols-3 gap-4">
            {[
              { key: 'approved_by' as const, label: 'Approved by', placeholder: 'Name and role', type: 'text' },
              { key: 'approval_date' as const, label: 'Approval date', placeholder: '', type: 'date' },
              { key: 'next_review_date' as const, label: 'Next review date', placeholder: '', type: 'date' },
            ].map(({ key, label, placeholder, type }) => (
              <div key={key}>
                <label className="block text-xs text-gray-400 mb-1">{label}</label>
                <input type={type} value={(deployment[key] as string) ?? ''} onChange={e => setDeployment(d => ({ ...d, [key]: e.target.value }))}
                  placeholder={placeholder}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
              </div>
            ))}
          </div>
          {/* Complaint and redress mechanism */}
          <div className="border-t border-gray-800 pt-5">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-white">Complaint and redress mechanism</h3>
              <p className="text-xs text-gray-500 mt-0.5">Required under EU AI Act Art. 27(1)(f)</p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Complaint channel</label>
                <input type="text" value={deployment.complaint_channel ?? ''} onChange={e => setDeployment(d => ({ ...d, complaint_channel: e.target.value }))}
                  placeholder="e.g. dedicated email address, online form, in-person procedure"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Escalation path</label>
                <textarea rows={2} value={deployment.complaint_escalation ?? ''} onChange={e => setDeployment(d => ({ ...d, complaint_escalation: e.target.value }))}
                  placeholder="e.g. first line: Customer Support within 5 days; escalation: Compliance Function within 15 days; external: national supervisory authority"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Tracking and reporting</label>
                <textarea rows={2} value={deployment.complaint_tracking ?? ''} onChange={e => setDeployment(d => ({ ...d, complaint_tracking: e.target.value }))}
                  placeholder="e.g. complaints logged in centralised system, quarterly reporting to AI Governance Committee"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>
            </div>
          </div>

          {/* Ongoing monitoring */}
          <div className="border-t border-gray-800 pt-5">
            <div className="mb-4">
              <h3 className="text-sm font-medium text-white">Ongoing monitoring and review</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Required by EU AI Act Art. 27 — must be updated when circumstances change
              </p>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">What will be monitored post-deployment?</label>
                <textarea rows={2} value={deployment.monitoring_what ?? ''} onChange={e => setDeployment(d => ({ ...d, monitoring_what: e.target.value }))}
                  placeholder="e.g. bias metrics, complaint volume, model accuracy drift, human oversight logs"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Monitoring frequency</label>
                <select value={deployment.monitoring_frequency ?? ''} onChange={e => setDeployment(d => ({ ...d, monitoring_frequency: e.target.value }))}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                  <option value="">Select frequency…</option>
                  {MONITORING_FREQUENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Trigger conditions for FRIA update</label>
                <textarea rows={2} value={deployment.monitoring_triggers ?? ''} onChange={e => setDeployment(d => ({ ...d, monitoring_triggers: e.target.value }))}
                  placeholder="e.g. substantial modification to the system, serious incident, new jurisprudence, mitigation failure"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
              </div>
            </div>
          </div>

          <button onClick={saveDeploymentData} className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-sm font-medium rounded-lg transition-colors">
            Save decision
          </button>
        </div>
      )}

      {/* ── Phase 4: Monitoring and Review ────────────────────────────────────── */}
      {tab === 'monitoring' && (
        <div className="space-y-6">
          <div>
            <h2 className="text-base font-semibold text-white">Phase 4 — Monitoring and Review</h2>
            <p className="text-xs text-gray-500 mt-0.5">Structured monitoring plan, governance arrangements, and methodology documentation.</p>
          </div>

          {/* SECTION A: Monitoring measures */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-medium text-white">Section A — Monitoring measures</h3>
                <p className="text-xs text-gray-500 mt-0.5">Add one block per monitoring area. Suggested: fairness, transparency, data protection, complaints.</p>
              </div>
              {!showMonitoringMeasureForm && (
                <button onClick={openNewMonitoringMeasure}
                  className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white text-sm rounded-lg transition-colors">
                  + Add monitoring area
                </button>
              )}
            </div>

            {showMonitoringMeasureForm && editingMonitoringMeasure && (
              <div className="mb-4 p-4 bg-gray-800/60 border border-rose-500/20 rounded-lg space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Monitoring area <span className="text-red-400">*</span></label>
                    <input type="text" value={editingMonitoringMeasure.area ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, area: e.target.value }))}
                      placeholder="e.g. Fairness and non-discrimination"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Monitoring frequency</label>
                    <select value={editingMonitoringMeasure.frequency ?? 'quarterly'}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, frequency: e.target.value }))}
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500">
                      {MONITORING_MEASURE_FREQUENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-gray-400 mb-1">What is monitored <span className="text-red-400">*</span></label>
                    <textarea rows={2} value={editingMonitoringMeasure.what_monitored ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, what_monitored: e.target.value }))}
                      placeholder="Specific metrics, outputs, or behaviours tracked"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Monitoring method</label>
                    <input type="text" value={editingMonitoringMeasure.method ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, method: e.target.value }))}
                      placeholder="e.g. automated dashboards, manual audits"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500" />
                  </div>
                  <div>
                    <label className="block text-xs text-gray-400 mb-1">Responsible roles</label>
                    <input type="text" value={editingMonitoringMeasure.responsible_roles ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, responsible_roles: e.target.value }))}
                      placeholder="e.g. Data Protection Officer, ML team"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-gray-400 mb-1">Trigger for action</label>
                    <input type="text" value={editingMonitoringMeasure.trigger_for_action ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, trigger_for_action: e.target.value }))}
                      placeholder="e.g. disparate impact exceeds 5%, more than 10 complaints per month"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500" />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs text-gray-400 mb-1">Actions to take</label>
                    <textarea rows={2} value={editingMonitoringMeasure.actions ?? ''}
                      onChange={e => setEditingMonitoringMeasure(m => ({ ...m, actions: e.target.value }))}
                      placeholder="e.g. escalate to AI Governance Committee, pause deployment, retrain model"
                      className="w-full bg-gray-800 border border-gray-700 rounded px-2 py-1.5 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={submitMonitoringMeasure}
                    disabled={!editingMonitoringMeasure.area || !editingMonitoringMeasure.what_monitored}
                    className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 disabled:opacity-40 text-white text-xs rounded-lg transition-colors">
                    {editingMonitoringIdx !== null ? 'Update' : 'Add'}
                  </button>
                  <button onClick={() => { setShowMonitoringMeasureForm(false); setEditingMonitoringMeasure(null); setEditingMonitoringIdx(null) }}
                    className="text-xs text-gray-400 hover:text-white transition-colors px-2">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {monitoringMeasures.length === 0 && !showMonitoringMeasureForm && (
              <p className="text-xs text-gray-600 text-center py-6">No monitoring areas added yet. Suggested: fairness, transparency, data protection, complaints.</p>
            )}

            <div className="space-y-3">
              {monitoringMeasures.map((measure, idx) => (
                <div key={idx} className="bg-gray-800/40 border border-gray-700 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-sm font-medium text-white">{measure.area}</span>
                    <div className="flex gap-2 flex-shrink-0">
                      <span className="text-[10px] text-gray-500 bg-gray-800 px-2 py-0.5 rounded">{measure.frequency}</span>
                      <button onClick={() => openEditMonitoringMeasure(idx)} className="text-[10px] text-gray-500 hover:text-rose-400 transition-colors">Edit</button>
                      <button onClick={() => removeMonitoringMeasure(idx)} className="text-[10px] text-gray-500 hover:text-red-400 transition-colors">Remove</button>
                    </div>
                  </div>
                  {measure.what_monitored && <p className="text-xs text-gray-400 mb-1"><span className="text-gray-600">Monitors:</span> {measure.what_monitored}</p>}
                  {measure.method && <p className="text-xs text-gray-500"><span className="text-gray-600">Method:</span> {measure.method}</p>}
                  {measure.responsible_roles && <p className="text-xs text-gray-500"><span className="text-gray-600">Responsible:</span> {measure.responsible_roles}</p>}
                  {measure.trigger_for_action && <p className="text-xs text-gray-500"><span className="text-gray-600">Trigger:</span> {measure.trigger_for_action}</p>}
                  {measure.actions && <p className="text-xs text-gray-500"><span className="text-gray-600">Actions:</span> {measure.actions}</p>}
                </div>
              ))}
            </div>
          </div>

          {/* SECTION B: Governance */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-white">Section B — Governance and oversight</h3>
              <p className="text-xs text-gray-500 mt-0.5">Who oversees ongoing compliance and how often do they meet?</p>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">AI Governance Committee composition</label>
              <textarea rows={2} value={deployment.governance_committee ?? ''} onChange={e => setDeployment(d => ({ ...d, governance_committee: e.target.value }))}
                placeholder="e.g. Risk, Compliance, Legal, IT, Data Protection"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Review frequency</label>
              <select value={deployment.governance_frequency ?? ''} onChange={e => setDeployment(d => ({ ...d, governance_frequency: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                <option value="">Select frequency…</option>
                {GOVERNANCE_FREQUENCY_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
          </div>

          {/* SECTION C: FRIA review cycle */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-white">Section C — FRIA review and update cycle</h3>
              <p className="text-xs text-gray-500 mt-0.5">When and why will this assessment be updated?</p>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">FRIA review frequency</label>
              <select value={deployment.fria_review_cycle ?? ''} onChange={e => setDeployment(d => ({ ...d, fria_review_cycle: e.target.value }))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                <option value="">Select frequency…</option>
                {FRIA_REVIEW_CYCLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Triggers requiring FRIA update</label>
              <textarea rows={3} value={deployment.fria_review_triggers ?? ''} onChange={e => setDeployment(d => ({ ...d, fria_review_triggers: e.target.value }))}
                placeholder="e.g. significant model changes, new data sources, monitoring identifies increased risk, regulatory changes"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
          </div>

          {/* SECTION D: Residual risk */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-white">Section D — Residual risk management</h3>
              <p className="text-xs text-gray-500 mt-0.5">Overall risk level remaining after all mitigations are applied.</p>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Overall residual risk after mitigation</label>
              <div className="space-y-2">
                {RESIDUAL_RISK_OVERALL_OPTIONS.map(opt => (
                  <label key={opt.value}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                      deployment.residual_risk_overall === opt.value
                        ? opt.value === 'low' ? 'border-green-500/40 bg-green-500/10'
                          : opt.value === 'medium' ? 'border-amber-500/40 bg-amber-500/10'
                          : opt.value === 'high' ? 'border-red-500/40 bg-red-500/10'
                          : 'border-gray-500/40 bg-gray-500/10'
                        : 'border-gray-700 hover:border-gray-600'
                    }`}>
                    <input type="radio" name="residual_risk_overall" value={opt.value}
                      checked={deployment.residual_risk_overall === opt.value}
                      onChange={() => setDeployment(d => ({ ...d, residual_risk_overall: opt.value }))}
                      className="accent-rose-500" />
                    <span className="text-sm text-white">{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Residual risk justification</label>
              <textarea rows={3} value={deployment.residual_risk_justification ?? ''} onChange={e => setDeployment(d => ({ ...d, residual_risk_justification: e.target.value }))}
                placeholder="Explain why residual risks are at this level and what ongoing controls ensure they remain manageable"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
          </div>

          {/* SECTION E: Methodology */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-sm font-medium text-white">Section E — Methodology and limitations</h3>
              <p className="text-xs text-gray-500 mt-0.5">Document how this assessment was conducted and its limitations.</p>
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">How scenarios were selected</label>
              <textarea rows={3} value={deployment.methodology_notes ?? ''} onChange={e => setDeployment(d => ({ ...d, methodology_notes: e.target.value }))}
                placeholder="e.g. based on sector-specific risk analysis, stakeholder input, review of similar deployed systems"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
            <div>
              <label className="block text-xs text-gray-400 mb-1">Assessment limitations</label>
              <textarea rows={3} value={deployment.methodology_limitations ?? ''} onChange={e => setDeployment(d => ({ ...d, methodology_limitations: e.target.value }))}
                placeholder="e.g. assessment conducted pre-deployment without real-world performance data; limited demographic data available for bias testing at this stage"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
            </div>
          </div>

          <button onClick={savePhase4} className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-sm font-medium rounded-lg transition-colors">
            Save Phase 4
          </button>
        </div>
      )}

      {/* ── Phase 5: Stakeholders ──────────────────────────────────────────────── */}
      {tab === 'stakeholders' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">Phase 5 — Stakeholder Consultation</h2>
              <p className="text-xs text-gray-500 mt-0.5">Record consultations with affected persons and relevant bodies.</p>
            </div>
            <button onClick={openNewStakeholder} className="px-3 py-1.5 bg-rose-600/80 hover:bg-rose-600 text-white text-sm rounded-lg transition-colors">
              + Add stakeholder
            </button>
          </div>

          {showStakeholderForm && editingStakeholder && (
            <div className="p-5 bg-gray-900 border border-rose-500/30 rounded-xl space-y-4">
              <h3 className="text-sm font-medium text-white">New stakeholder consultation</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Category</label>
                  <select value={editingStakeholder.category ?? 'affected_persons'}
                    onChange={e => setEditingStakeholder(s => ({ ...s, category: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500">
                    {STAKEHOLDER_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Name <span className="text-red-400">*</span></label>
                  <input type="text" value={editingStakeholder.name ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, name: e.target.value }))}
                    placeholder="Full name"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Organisation</label>
                  <input type="text" value={editingStakeholder.organisation ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, organisation: e.target.value }))}
                    placeholder="Organisation name"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1">Consultation date</label>
                  <input type="date" value={editingStakeholder.consultation_date ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, consultation_date: e.target.value }))}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">Role / involvement description</label>
                  <input type="text" value={editingStakeholder.role_description ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, role_description: e.target.value }))}
                    placeholder="Their role in relation to the AI system"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">Feedback summary</label>
                  <textarea rows={2} value={editingStakeholder.feedback_summary ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, feedback_summary: e.target.value }))}
                    placeholder="Key points raised during consultation"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">How this consultation influenced the system or assessment</label>
                  <textarea rows={2} value={editingStakeholder.input_incorporated ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, input_incorporated: e.target.value }))}
                    placeholder="Describe how this stakeholder's input was acted upon or incorporated"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs text-gray-400 mb-1">Dissent or unresolved concerns (optional)</label>
                  <textarea rows={2} value={editingStakeholder.dissent_notes ?? ''} onChange={e => setEditingStakeholder(s => ({ ...s, dissent_notes: e.target.value }))}
                    placeholder="Record any concerns raised that could not be fully addressed, or disagreements between stakeholders. Good practice per ECNL/DIHR FRIA Guide Section 5."
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-sm focus:outline-none focus:border-rose-500 resize-none" />
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={submitStakeholder} className="px-4 py-2 bg-rose-600/80 hover:bg-rose-600 text-white text-sm rounded-lg transition-colors">Save</button>
                <button onClick={() => { setShowStakeholderForm(false); setEditingStakeholder(null) }} className="px-4 py-2 text-gray-400 hover:text-white text-sm transition-colors">Cancel</button>
              </div>
            </div>
          )}

          {stakeholders.length === 0 && !showStakeholderForm && (
            <div className="text-center py-12 text-gray-500 text-sm">No stakeholders recorded yet</div>
          )}

          {stakeholders.map(stakeholder => {
            const cat = STAKEHOLDER_CATEGORIES.find(c => c.value === stakeholder.category)
            return (
              <div key={stakeholder.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-white">{stakeholder.name}</span>
                      {stakeholder.organisation && <span className="text-xs text-gray-500">{stakeholder.organisation}</span>}
                      <span className="px-2 py-0.5 bg-gray-800 border border-gray-700 rounded text-[10px] text-gray-400">
                        {cat?.label ?? stakeholder.category}
                      </span>
                    </div>
                    {stakeholder.role_description && <p className="text-xs text-gray-400 mb-1">{stakeholder.role_description}</p>}
                    {stakeholder.feedback_summary && <p className="text-xs text-gray-500">{stakeholder.feedback_summary}</p>}
                    {stakeholder.input_incorporated && (
                      <p className="text-xs text-gray-500 mt-1"><span className="text-gray-600">Influence:</span> {stakeholder.input_incorporated}</p>
                    )}
                    {stakeholder.dissent_notes && (
                      <p className="text-xs text-amber-600 mt-1"><span className="text-amber-700">Dissent:</span> {stakeholder.dissent_notes}</p>
                    )}
                    {stakeholder.consultation_date && <p className="text-xs text-gray-600 mt-1">Consulted: {stakeholder.consultation_date}</p>}
                  </div>
                  <button onClick={() => handleDeleteStakeholder(stakeholder.id!)} className="text-xs text-gray-500 hover:text-red-400 transition-colors flex-shrink-0">
                    Delete
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
