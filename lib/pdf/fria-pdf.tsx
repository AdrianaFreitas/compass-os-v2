import React from 'react'
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer'
import { STAKEHOLDER_CATEGORIES, type MonitoringMeasure } from '@/lib/data/fria-utils'

// ─── Data types ────────────────────────────────────────────────────────────────

export interface FRIAPDFContext {
  purpose_description: string | null
  deployment_context: string | null
  affected_populations: string | null
  geographic_scope: string | null
  operator_name: string | null
  assessor_name: string | null
  assessment_date: string | null
  review_date: string | null
  fria_team_composition: string | null
  stakeholder_selection_methodology: string | null
}

export interface FRIAPDFScenario {
  id: string
  right_name: string
  scenario_description: string
  likelihood: string
  interference_level: string
  scope: string
  priority_level: string
  justification: string | null
  absolute_right: boolean
  scenario_number: number | null
  affected_group: string | null
  driving_factors: string | null
  scenario_label: string | null
  gravity_of_impact: string | null
  irreversibility: string | null
  power_imbalance: string | null
}

export interface FRIAPDFMitigation {
  scenario_id: string
  mitigation_type: string
  description: string
  owner: string | null
  status: string
  residual_risk: string | null
  effectiveness_justification: string | null
}

export interface FRIAPDFDeployment {
  recommendation: string | null
  rationale: string | null
  conditions: string | null
  approved_by: string | null
  approval_date: string | null
  next_review_date: string | null
  // Phase 3 complaint
  complaint_channel: string | null
  complaint_escalation: string | null
  complaint_tracking: string | null
  // Phase 3 simple monitoring
  monitoring_what: string | null
  monitoring_frequency: string | null
  monitoring_triggers: string | null
  // Phase 4
  monitoring_measures: MonitoringMeasure[] | null
  governance_committee: string | null
  governance_frequency: string | null
  fria_review_cycle: string | null
  fria_review_triggers: string | null
  residual_risk_overall: string | null
  residual_risk_justification: string | null
  methodology_notes: string | null
  methodology_limitations: string | null
}

export interface FRIAPDFStakeholder {
  category: string
  name: string
  organisation: string | null
  role_description: string | null
  consultation_date: string | null
  feedback_summary: string | null
  input_incorporated: string | null
  dissent_notes: string | null
}

export interface FRIAPDFData {
  systemName: string
  generatedDate: string
  context: FRIAPDFContext | null
  scenarios: FRIAPDFScenario[]
  mitigations: FRIAPDFMitigation[]
  deployment: FRIAPDFDeployment | null
  stakeholders: FRIAPDFStakeholder[]
}

// ─── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: {
    backgroundColor: '#FFFFFF',
    fontFamily: 'Helvetica',
    paddingTop: 60,
    paddingBottom: 60,
    paddingLeft: 50,
    paddingRight: 50,
  },
  header: {
    position: 'absolute',
    top: 20,
    left: 50,
    right: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1pt solid #E5E7EB',
    paddingBottom: 8,
  },
  headerText: { fontSize: 8, color: '#9CA3AF' },
  footer: {
    position: 'absolute',
    bottom: 20,
    left: 50,
    right: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTop: '1pt solid #E5E7EB',
    paddingTop: 6,
  },
  footerText: { fontSize: 7, color: '#9CA3AF' },

  // Cover
  coverPage: {
    backgroundColor: '#FFFFFF',
    paddingTop: 80,
    paddingBottom: 60,
    paddingLeft: 60,
    paddingRight: 60,
  },
  coverBadge: {
    backgroundColor: '#FFF1F2',
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    alignSelf: 'flex-start',
    marginBottom: 24,
  },
  coverBadgeText: { fontSize: 9, color: '#BE123C', fontFamily: 'Helvetica-Bold' },
  coverTitle: { fontSize: 28, color: '#111827', fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  coverSubtitle: { fontSize: 14, color: '#6B7280', marginBottom: 6 },
  coverMeta: { fontSize: 9, color: '#9CA3AF', marginBottom: 40 },

  metricGrid: { flexDirection: 'row', gap: 10, marginBottom: 0 },
  metricCard: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    border: '1pt solid #E5E7EB',
    borderRadius: 6,
    padding: 12,
  },
  metricLabel: { fontSize: 8, color: '#6B7280', marginBottom: 4 },
  metricValue: { fontSize: 20, color: '#111827', fontFamily: 'Helvetica-Bold' },

  // Sections
  sectionHeader: {
    backgroundColor: '#FFF1F2',
    borderLeft: '3pt solid #E11D48',
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 10,
    marginTop: 16,
  },
  sectionTitle: { fontSize: 11, color: '#111827', fontFamily: 'Helvetica-Bold' },
  sectionSubtitle: { fontSize: 8, color: '#6B7280', marginTop: 2 },

  subHeader: {
    backgroundColor: '#F9FAFB',
    borderLeft: '2pt solid #D1D5DB',
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 6,
    marginTop: 10,
  },
  subHeaderText: { fontSize: 9, color: '#374151', fontFamily: 'Helvetica-Bold' },
  subHeaderNote: { fontSize: 7, color: '#9CA3AF', marginTop: 1 },

  // Table
  table: { border: '1pt solid #E5E7EB', borderRadius: 4, marginBottom: 10 },
  tableRow: { flexDirection: 'row', borderBottom: '1pt solid #F3F4F6' },
  tableRowLast: { flexDirection: 'row' },
  tableLabel: { width: '35%', backgroundColor: '#F9FAFB', padding: '6 8', fontSize: 8, color: '#6B7280' },
  tableValue: { flex: 1, padding: '6 8', fontSize: 8, color: '#111827' },

  // Scenario card
  scenarioCard: { border: '1pt solid #E5E7EB', borderRadius: 4, marginBottom: 10, padding: 10 },
  scenarioCardCritical: { border: '1pt solid #FECACA', backgroundColor: '#FFF5F5', borderRadius: 4, marginBottom: 10, padding: 10 },
  scenarioCardHigh: { border: '1pt solid #FED7AA', backgroundColor: '#FFFBF5', borderRadius: 4, marginBottom: 10, padding: 10 },
  scenarioRightRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: 4, flexWrap: 'wrap' },
  scenarioRightName: { fontSize: 9, color: '#111827', fontFamily: 'Helvetica-Bold' },
  absoluteBadge: { backgroundColor: '#FEE2E2', borderRadius: 2, paddingHorizontal: 4, paddingVertical: 1, fontSize: 7, color: '#991B1B' },
  priorityBadge: { borderRadius: 2, paddingHorizontal: 5, paddingVertical: 2, fontSize: 7, fontFamily: 'Helvetica-Bold' },
  scenarioMeta: { fontSize: 8, color: '#6B7280', marginBottom: 4 },
  scenarioDesc: { fontSize: 8, color: '#374151', marginBottom: 4 },
  scenarioJustif: { fontSize: 7, color: '#9CA3AF', fontStyle: 'italic', marginBottom: 4 },

  severityGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginBottom: 6 },
  severityItem: { backgroundColor: '#F9FAFB', border: '1pt solid #E5E7EB', borderRadius: 3, paddingHorizontal: 6, paddingVertical: 3, minWidth: '30%' },
  severityLabel: { fontSize: 6, color: '#9CA3AF', marginBottom: 1 },
  severityValue: { fontSize: 7, color: '#374151', fontFamily: 'Helvetica-Bold' },

  // Mitigation
  mitigationRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, paddingVertical: 4, borderTop: '1pt solid #F3F4F6' },
  mitigationBullet: { fontSize: 8, color: '#E11D48', marginTop: 1 },
  mitigationContent: { flex: 1 },
  mitigationTitle: { fontSize: 7, color: '#374151', marginBottom: 2 },
  mitigationEffective: { fontSize: 7, color: '#6B7280', fontStyle: 'italic', marginBottom: 2 },
  statusBadge: { borderRadius: 2, paddingHorizontal: 4, paddingVertical: 1, fontSize: 7 },
  residualBadge: { borderRadius: 2, paddingHorizontal: 4, paddingVertical: 1, fontSize: 7, marginLeft: 2 },
  residualSummary: { marginTop: 4, paddingTop: 4, borderTop: '1pt solid #E5E7EB', flexDirection: 'row', alignItems: 'center', gap: 6 },
  residualSummaryText: { fontSize: 7, color: '#6B7280' },

  // Complaint mechanism
  complaintBox: { border: '1pt solid #E5E7EB', borderRadius: 4, padding: 10, marginBottom: 10 },
  complaintTitle: { fontSize: 9, color: '#374151', fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  complaintRow: { flexDirection: 'row', marginBottom: 4 },
  complaintLabel: { width: '35%', fontSize: 8, color: '#9CA3AF' },
  complaintValue: { flex: 1, fontSize: 8, color: '#374151' },

  // Monitoring section
  monitoringBox: { border: '1pt solid #DBEAFE', borderRadius: 4, padding: 10, backgroundColor: '#EFF6FF', marginTop: 8 },
  monitoringTitle: { fontSize: 9, color: '#1E3A8A', fontFamily: 'Helvetica-Bold', marginBottom: 6 },
  monitoringRow: { flexDirection: 'row', marginBottom: 4 },
  monitoringLabel: { width: '40%', fontSize: 8, color: '#3B82F6' },
  monitoringValue: { flex: 1, fontSize: 8, color: '#1E3A8A' },

  // Phase 4 monitoring measure card
  measureCard: { border: '1pt solid #E5E7EB', borderRadius: 4, padding: 8, marginBottom: 8, backgroundColor: '#FAFAFA' },
  measureArea: { fontSize: 9, color: '#111827', fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  measureRow: { flexDirection: 'row', marginBottom: 2 },
  measureLabel: { width: '32%', fontSize: 7, color: '#9CA3AF' },
  measureValue: { flex: 1, fontSize: 7, color: '#374151' },

  // Residual risk overall badge
  riskOverallBadge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 4, alignSelf: 'flex-start', marginBottom: 6 },

  // Stakeholder
  stakeholderCard: { border: '1pt solid #E5E7EB', borderRadius: 4, padding: 8, marginBottom: 6 },
  stakeholderName: { fontSize: 9, color: '#111827', fontFamily: 'Helvetica-Bold', marginBottom: 2 },
  stakeholderMeta: { fontSize: 8, color: '#6B7280', marginBottom: 2 },
  stakeholderFeedback: { fontSize: 7, color: '#374151', fontStyle: 'italic', marginBottom: 2 },
  stakeholderInfluence: { fontSize: 7, color: '#374151', marginBottom: 2 },
  stakeholderDissent: { fontSize: 7, color: '#92400E', fontStyle: 'italic' },

  // Deployment
  deploymentBox: { border: '1pt solid #E5E7EB', borderRadius: 4, padding: 12, marginBottom: 10 },
  deploymentRec: { fontSize: 12, color: '#111827', fontFamily: 'Helvetica-Bold', marginBottom: 4 },
  deploymentText: { fontSize: 8, color: '#374151', marginBottom: 6 },
  deploymentMeta: { fontSize: 8, color: '#6B7280' },

  // Generic
  bodyText: { fontSize: 8, color: '#374151', marginBottom: 6 },
  smallText: { fontSize: 7, color: '#9CA3AF' },
  divider: { borderBottom: '1pt solid #F3F4F6', marginVertical: 8 },
})

// ─── Helpers ──────────────────────────────────────────────────────────────────

function priorityStyle(level: string): Record<string, string | number> {
  switch (level) {
    case 'critical': return { backgroundColor: '#FEE2E2', color: '#991B1B' }
    case 'high': return { backgroundColor: '#FFEDD5', color: '#9A3412' }
    case 'medium': return { backgroundColor: '#FEF9C3', color: '#713F12' }
    default: return { backgroundColor: '#DCFCE7', color: '#14532D' }
  }
}

function statusStyle(status: string): Record<string, string | number> {
  switch (status) {
    case 'monitored': return { backgroundColor: '#DCFCE7', color: '#14532D' }
    case 'implemented': return { backgroundColor: '#DBEAFE', color: '#1E3A8A' }
    default: return { backgroundColor: '#F3F4F6', color: '#6B7280' }
  }
}

function residualRiskStyle(risk: string | null): Record<string, string | number> {
  switch (risk) {
    case 'high': return { backgroundColor: '#FEE2E2', color: '#991B1B' }
    case 'medium': return { backgroundColor: '#FEF9C3', color: '#713F12' }
    case 'low': return { backgroundColor: '#DCFCE7', color: '#14532D' }
    case 'eliminated': return { backgroundColor: '#D1FAE5', color: '#065F46' }
    default: return { backgroundColor: '#F3F4F6', color: '#6B7280' }
  }
}

function residualRiskLabel(risk: string | null): string {
  switch (risk) {
    case 'high': return 'Residual: HIGH'
    case 'medium': return 'Residual: MED'
    case 'low': return 'Residual: LOW'
    case 'eliminated': return 'Eliminated'
    default: return ''
  }
}

function overallResidualRisk(mitigations: FRIAPDFMitigation[]): string | null {
  const order = ['eliminated', 'low', 'medium', 'high']
  return mitigations.reduce<string | null>((max, m) => {
    if (!m.residual_risk) return max
    if (!max) return m.residual_risk
    return order.indexOf(m.residual_risk) > order.indexOf(max) ? m.residual_risk : max
  }, null)
}

function deploymentStyle(rec: string): Record<string, string | number> {
  switch (rec) {
    case 'proceed': return { borderLeft: '3pt solid #16A34A', backgroundColor: '#F0FDF4' }
    case 'proceed_with_conditions': return { borderLeft: '3pt solid #D97706', backgroundColor: '#FFFBEB' }
    case 'suspend_pending_mitigations': return { borderLeft: '3pt solid #EA580C', backgroundColor: '#FFF7ED' }
    case 'do_not_deploy': return { borderLeft: '3pt solid #DC2626', backgroundColor: '#FEF2F2' }
    default: return {}
  }
}

function deploymentLabel(rec: string): string {
  switch (rec) {
    case 'proceed': return 'Proceed'
    case 'proceed_with_conditions': return 'Proceed with conditions'
    case 'suspend_pending_mitigations': return 'Suspend pending mitigations'
    case 'do_not_deploy': return 'Do not deploy'
    default: return rec
  }
}

function residualOverallLabel(val: string | null): string {
  switch (val) {
    case 'low': return 'Low — acceptable and manageable'
    case 'medium': return 'Medium — acceptable with conditions'
    case 'high': return 'High — requires additional mitigation'
    case 'not_assessed': return 'Not yet assessed'
    default: return val ?? '—'
  }
}

function monitoringFrequencyLabel(freq: string | null): string {
  switch (freq) {
    case 'monthly': return 'Monthly'
    case 'quarterly': return 'Quarterly'
    case 'semi_annually': return 'Semi-annually'
    case 'annually': return 'Annually'
    case 'significant_change': return 'After each significant change'
    case 'three_months': return 'Every 3 months'
    case 'six_months': return 'Every 6 months'
    case 'continuous': return 'Continuous'
    default: return freq ?? '—'
  }
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ')
}

function groupScenarios(scenarios: FRIAPDFScenario[]): FRIAPDFScenario[][] {
  const groups = new Map<string, FRIAPDFScenario[]>()
  for (const s of scenarios) {
    const key = s.scenario_number != null ? `sn-${s.scenario_number}` : `id-${s.id}`
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(s)
  }
  return Array.from(groups.values())
}

function getGroupPriority(group: FRIAPDFScenario[]): string {
  const order = ['low', 'medium', 'high', 'critical']
  return group.reduce((max, s) => {
    return order.indexOf(s.priority_level) > order.indexOf(max) ? s.priority_level : max
  }, 'low')
}

// ─── Page wrapper ─────────────────────────────────────────────────────────────

function PageWrapper({ children, systemName, generatedDate }: {
  children: React.ReactNode
  systemName: string
  generatedDate: string
}) {
  return (
    <Page size="A4" style={styles.page}>
      <View style={styles.header} fixed>
        <Text style={styles.headerText}>COMPASS OS — Fundamental Rights Impact Assessment</Text>
        <Text style={styles.headerText}>{systemName}</Text>
      </View>
      {children}
      <View style={styles.footer} fixed>
        <Text style={styles.footerText}>EU AI Act Art. 27 · ECNL/DIHR FRIA Guide (Dec 2025)</Text>
        <Text style={styles.footerText}>Generated {generatedDate}</Text>
      </View>
    </Page>
  )
}

// ─── Cover page ───────────────────────────────────────────────────────────────

function CoverPage({ data }: { data: FRIAPDFData }) {
  const scenarioGroups = groupScenarios(data.scenarios)
  const criticalCount = scenarioGroups.filter(g => getGroupPriority(g) === 'critical').length

  return (
    <Page size="A4" style={styles.coverPage}>
      <View style={styles.coverBadge}>
        <Text style={styles.coverBadgeText}>EU AI ACT ART. 27</Text>
      </View>
      <Text style={styles.coverTitle}>Fundamental Rights</Text>
      <Text style={styles.coverTitle}>Impact Assessment</Text>
      <View style={{ marginBottom: 4 }} />
      <Text style={styles.coverSubtitle}>{data.systemName}</Text>
      <Text style={styles.coverMeta}>
        Generated {data.generatedDate}{'  '}·{'  '}ECNL/DIHR FRIA Guide (Dec 2025)
      </Text>
      <View style={styles.metricGrid}>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Scenarios assessed</Text>
          <Text style={styles.metricValue}>{scenarioGroups.length}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Rights examined</Text>
          <Text style={styles.metricValue}>{data.scenarios.length}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Critical risks</Text>
          <Text style={[styles.metricValue, { color: criticalCount > 0 ? '#DC2626' : '#111827' }]}>{criticalCount}</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricLabel}>Mitigations</Text>
          <Text style={styles.metricValue}>{data.mitigations.length}</Text>
        </View>
      </View>
      {data.deployment?.recommendation && (
        <View style={{ marginTop: 20, ...deploymentStyle(data.deployment.recommendation), borderRadius: 4, padding: 12 }}>
          <Text style={{ fontSize: 9, color: '#6B7280', marginBottom: 4 }}>Deployment decision</Text>
          <Text style={{ fontSize: 13, color: '#111827', fontFamily: 'Helvetica-Bold' }}>
            {deploymentLabel(data.deployment.recommendation)}
          </Text>
          {data.deployment.approved_by && (
            <Text style={{ fontSize: 8, color: '#6B7280', marginTop: 4 }}>
              Approved by: {data.deployment.approved_by}
              {data.deployment.approval_date ? `  ·  ${data.deployment.approval_date}` : ''}
            </Text>
          )}
        </View>
      )}
      {(data.context?.assessor_name || data.context?.assessment_date) && (
        <View style={{ marginTop: 16 }}>
          <Text style={styles.smallText}>
            Assessor: {data.context?.assessor_name ?? '—'}
            {'  '}·{'  '}Assessment date: {data.context?.assessment_date ?? '—'}
            {'  '}·{'  '}Next review: {data.context?.review_date ?? '—'}
          </Text>
        </View>
      )}
    </Page>
  )
}

// ─── Phase 1: Context ─────────────────────────────────────────────────────────

function ContextSection({ ctx }: { ctx: FRIAPDFContext }) {
  const rows = [
    { label: 'Purpose description', value: ctx.purpose_description },
    { label: 'Deployment context', value: ctx.deployment_context },
    { label: 'Affected populations', value: ctx.affected_populations },
    { label: 'Geographic scope', value: ctx.geographic_scope },
    { label: 'Deploying organisation', value: ctx.operator_name },
    { label: 'FRIA assessor', value: ctx.assessor_name },
    { label: 'Assessment date', value: ctx.assessment_date },
    { label: 'Next review date', value: ctx.review_date },
    { label: 'FRIA team composition', value: ctx.fria_team_composition },
    { label: 'Stakeholder selection methodology', value: ctx.stakeholder_selection_methodology },
  ].filter(r => r.value)

  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Phase 1 — Context Setting</Text>
        <Text style={styles.sectionSubtitle}>System purpose, affected populations, and assessment ownership</Text>
      </View>
      <View style={styles.table}>
        {rows.map((row, i) => (
          <View key={row.label} style={i < rows.length - 1 ? styles.tableRow : styles.tableRowLast}>
            <Text style={styles.tableLabel}>{row.label}</Text>
            <Text style={styles.tableValue}>{row.value ?? '—'}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}

// ─── Phase 2: Impact Assessment ───────────────────────────────────────────────

function ScenariosSection({ scenarios, mitigations }: { scenarios: FRIAPDFScenario[]; mitigations: FRIAPDFMitigation[] }) {
  const groups = groupScenarios(scenarios)

  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Phase 2 — Impact Assessment</Text>
        <Text style={styles.sectionSubtitle}>
          {groups.length} scenario{groups.length !== 1 ? 's' : ''} across {scenarios.length} fundamental right{scenarios.length !== 1 ? 's' : ''}
        </Text>
      </View>

      {groups.map((group, gi) => {
        const first = group[0]
        const priority = getGroupPriority(group)
        const groupMitigations = mitigations.filter(m => group.some(s => s.id === m.scenario_id))
        const cardStyle = priority === 'critical' ? styles.scenarioCardCritical :
          priority === 'high' ? styles.scenarioCardHigh : styles.scenarioCard
        const worstResidual = overallResidualRisk(groupMitigations)

        return (
          <View key={gi} style={cardStyle}>
            {/* Rights */}
            <View style={styles.scenarioRightRow}>
              {group.map((s, si) => (
                <View key={si} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={styles.scenarioRightName}>{s.right_name}</Text>
                  {s.absolute_right && <Text style={styles.absoluteBadge}>ABSOLUTE</Text>}
                </View>
              ))}
            </View>

            {/* Priority + scenario type */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 6 }}>
              <Text style={[styles.priorityBadge, priorityStyle(priority)]}>{priority.toUpperCase()}</Text>
              {first.scenario_label && (
                <Text style={{ fontSize: 7, color: '#6B7280', backgroundColor: '#F3F4F6', paddingHorizontal: 5, paddingVertical: 2, borderRadius: 2 }}>
                  {first.scenario_label === 'worst_case' ? 'Worst case' : 'Typical'}
                </Text>
              )}
            </View>

            <Text style={styles.scenarioDesc}>{first.scenario_description}</Text>

            {first.affected_group && (
              <View style={{ flexDirection: 'row', marginBottom: 3 }}>
                <Text style={{ fontSize: 7, color: '#9CA3AF', width: '28%' }}>Affected groups:</Text>
                <Text style={{ flex: 1, fontSize: 7, color: '#374151' }}>{first.affected_group}</Text>
              </View>
            )}
            {first.driving_factors && (
              <View style={{ flexDirection: 'row', marginBottom: 6 }}>
                <Text style={{ fontSize: 7, color: '#9CA3AF', width: '28%' }}>Driving factors:</Text>
                <Text style={{ flex: 1, fontSize: 7, color: '#374151' }}>{first.driving_factors}</Text>
              </View>
            )}

            {/* 5-parameter severity grid */}
            <View style={styles.severityGrid}>
              {[
                { label: 'Extent of interference', value: first.interference_level },
                { label: 'Scope of impact', value: first.scope },
                { label: 'Likelihood', value: first.likelihood },
                ...(first.gravity_of_impact ? [{ label: 'Gravity of impact', value: first.gravity_of_impact }] : []),
                ...(first.irreversibility ? [{ label: 'Irreversibility', value: first.irreversibility }] : []),
                ...(first.power_imbalance ? [{ label: 'Power imbalance', value: first.power_imbalance }] : []),
              ].map(item => (
                <View key={item.label} style={styles.severityItem}>
                  <Text style={styles.severityLabel}>{item.label}</Text>
                  <Text style={styles.severityValue}>{capitalize(item.value)}</Text>
                </View>
              ))}
            </View>

            {first.justification && <Text style={styles.scenarioJustif}>{first.justification}</Text>}

            {/* Mitigations */}
            {groupMitigations.length > 0 && (
              <View style={{ marginTop: 6 }}>
                <Text style={{ fontSize: 7, color: '#6B7280', marginBottom: 3, fontFamily: 'Helvetica-Bold' }}>
                  Mitigation measures ({groupMitigations.length})
                </Text>
                {groupMitigations.map((m, mi) => (
                  <View key={mi} style={styles.mitigationRow}>
                    <Text style={styles.mitigationBullet}>{`>`}</Text>
                    <View style={styles.mitigationContent}>
                      <Text style={styles.mitigationTitle}>
                        [{capitalize(m.mitigation_type)}] {m.description}
                      </Text>
                      {m.effectiveness_justification && (
                        <Text style={styles.mitigationEffective}>
                          Why effective: {m.effectiveness_justification}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.statusBadge, statusStyle(m.status)]}>{m.status}</Text>
                    {m.residual_risk && (
                      <Text style={[styles.residualBadge, residualRiskStyle(m.residual_risk)]}>
                        {residualRiskLabel(m.residual_risk)}
                      </Text>
                    )}
                  </View>
                ))}
                {worstResidual && (
                  <View style={styles.residualSummary}>
                    <Text style={styles.residualSummaryText}>Overall residual risk for this scenario:</Text>
                    <Text style={[styles.statusBadge, residualRiskStyle(worstResidual)]}>
                      {worstResidual.toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}

// ─── Phase 3: Deployment Decision ─────────────────────────────────────────────

function DeploymentSection({ dep }: { dep: FRIAPDFDeployment }) {
  const hasComplaint = dep.complaint_channel || dep.complaint_escalation || dep.complaint_tracking
  const hasSimpleMonitoring = dep.monitoring_what || dep.monitoring_frequency || dep.monitoring_triggers

  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Phase 3 — Deployment Decision</Text>
        <Text style={styles.sectionSubtitle}>Deployment recommendation, complaint mechanism, and immediate monitoring obligations</Text>
      </View>

      {dep.recommendation ? (
        <View style={[styles.deploymentBox, deploymentStyle(dep.recommendation)]}>
          <Text style={styles.deploymentRec}>{deploymentLabel(dep.recommendation)}</Text>
          {dep.rationale && <Text style={styles.deploymentText}>{dep.rationale}</Text>}
          {dep.conditions && (
            <View>
              <Text style={{ fontSize: 8, color: '#6B7280', fontFamily: 'Helvetica-Bold', marginBottom: 2 }}>Conditions:</Text>
              <Text style={styles.deploymentText}>{dep.conditions}</Text>
            </View>
          )}
          <View style={styles.divider} />
          <Text style={styles.deploymentMeta}>
            Approved by: {dep.approved_by ?? '—'}{'  '}·{'  '}
            Approval date: {dep.approval_date ?? '—'}{'  '}·{'  '}
            Next review: {dep.next_review_date ?? '—'}
          </Text>
        </View>
      ) : (
        <Text style={styles.bodyText}>No deployment decision recorded.</Text>
      )}

      {/* Complaint mechanism */}
      {hasComplaint && (
        <View style={styles.complaintBox}>
          <Text style={styles.complaintTitle}>Complaint and redress mechanism  (Art. 27(1)(f))</Text>
          {dep.complaint_channel && (
            <View style={styles.complaintRow}>
              <Text style={styles.complaintLabel}>Complaint channel:</Text>
              <Text style={styles.complaintValue}>{dep.complaint_channel}</Text>
            </View>
          )}
          {dep.complaint_escalation && (
            <View style={styles.complaintRow}>
              <Text style={styles.complaintLabel}>Escalation path:</Text>
              <Text style={styles.complaintValue}>{dep.complaint_escalation}</Text>
            </View>
          )}
          {dep.complaint_tracking && (
            <View style={styles.complaintRow}>
              <Text style={styles.complaintLabel}>Tracking and reporting:</Text>
              <Text style={styles.complaintValue}>{dep.complaint_tracking}</Text>
            </View>
          )}
        </View>
      )}

      {/* Simple monitoring */}
      {hasSimpleMonitoring && (
        <View style={styles.monitoringBox}>
          <Text style={styles.monitoringTitle}>Ongoing monitoring obligations</Text>
          {dep.monitoring_what && (
            <View style={styles.monitoringRow}>
              <Text style={styles.monitoringLabel}>What will be monitored:</Text>
              <Text style={styles.monitoringValue}>{dep.monitoring_what}</Text>
            </View>
          )}
          {dep.monitoring_frequency && (
            <View style={styles.monitoringRow}>
              <Text style={styles.monitoringLabel}>Monitoring frequency:</Text>
              <Text style={styles.monitoringValue}>{monitoringFrequencyLabel(dep.monitoring_frequency)}</Text>
            </View>
          )}
          {dep.monitoring_triggers && (
            <View style={styles.monitoringRow}>
              <Text style={styles.monitoringLabel}>Triggers for FRIA update:</Text>
              <Text style={styles.monitoringValue}>{dep.monitoring_triggers}</Text>
            </View>
          )}
        </View>
      )}
    </View>
  )
}

// ─── Phase 4: Monitoring and Review ──────────────────────────────────────────

function residualOverallColor(val: string | null): string {
  switch (val) {
    case 'low': return '#155724'
    case 'medium': return '#856404'
    case 'high': return '#721c24'
    default: return '#666666'
  }
}

function MonitoringSection({ dep }: { dep: FRIAPDFDeployment }) {
  const measures = Array.isArray(dep.monitoring_measures) ? dep.monitoring_measures : []

  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Phase 4 — Monitoring and Review</Text>
        <Text style={styles.sectionSubtitle}>EU AI Act Art. 27 — post-deployment monitoring obligation</Text>
      </View>

      {/* Section A: Monitoring measures */}
      <View>
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>Section A — Monitoring measures</Text>
        </View>
        {measures.length === 0 ? (
          <Text style={{ fontSize: 8, color: '#9CA3AF', fontStyle: 'italic', marginBottom: 8 }}>
            No monitoring measures recorded.
          </Text>
        ) : (
          measures.map((m, i) => (
            <View key={i}>
              <View style={styles.measureCard}>
                <Text style={styles.measureArea}>{m.area}</Text>
                {[
                  { label: 'What is monitored:', value: m.what_monitored },
                  { label: 'Method:', value: m.method },
                  { label: 'Frequency:', value: monitoringFrequencyLabel(m.frequency) },
                  { label: 'Responsible roles:', value: m.responsible_roles },
                  { label: 'Trigger for action:', value: m.trigger_for_action },
                  { label: 'Actions:', value: m.actions },
                ].filter(r => r.value).map(r => (
                  <View key={r.label} style={styles.measureRow}>
                    <Text style={styles.measureLabel}>{r.label}</Text>
                    <Text style={styles.measureValue}>{r.value}</Text>
                  </View>
                ))}
              </View>
              {i < measures.length - 1 && <View style={{ borderBottom: '1pt solid #E5E7EB', marginBottom: 8 }} />}
            </View>
          ))
        )}
      </View>

      {/* Section B: Governance and oversight */}
      <View>
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>Section B — Governance and oversight</Text>
        </View>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <Text style={styles.tableLabel}>AI Governance Committee</Text>
            <Text style={styles.tableValue}>{dep.governance_committee || 'Not specified'}</Text>
          </View>
          <View style={styles.tableRowLast}>
            <Text style={styles.tableLabel}>Review frequency</Text>
            <Text style={styles.tableValue}>
              {dep.governance_frequency ? monitoringFrequencyLabel(dep.governance_frequency) : 'Not specified'}
            </Text>
          </View>
        </View>
      </View>

      {/* Section C: FRIA review and update cycle */}
      <View>
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>Section C — FRIA review and update cycle</Text>
        </View>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <Text style={styles.tableLabel}>Review cycle</Text>
            <Text style={styles.tableValue}>
              {dep.fria_review_cycle ? monitoringFrequencyLabel(dep.fria_review_cycle) : 'Not specified'}
            </Text>
          </View>
          <View style={styles.tableRowLast}>
            <Text style={styles.tableLabel}>Update triggers</Text>
            <Text style={styles.tableValue}>{dep.fria_review_triggers || 'Not specified'}</Text>
          </View>
        </View>
      </View>

      {/* Section D: Residual risk management */}
      <View>
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>Section D — Residual risk management</Text>
        </View>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <Text style={styles.tableLabel}>Overall residual risk</Text>
            <Text style={[styles.tableValue, {
              color: residualOverallColor(dep.residual_risk_overall),
              fontFamily: 'Helvetica-Bold',
            }]}>
              {residualOverallLabel(dep.residual_risk_overall)}
            </Text>
          </View>
          <View style={styles.tableRowLast}>
            <Text style={styles.tableLabel}>Justification</Text>
            <Text style={styles.tableValue}>{dep.residual_risk_justification || 'Not provided'}</Text>
          </View>
        </View>
      </View>

      {/* Section E: Methodology and limitations */}
      <View>
        <View style={styles.subHeader}>
          <Text style={styles.subHeaderText}>Section E — Methodology and limitations</Text>
        </View>
        <View style={styles.table}>
          <View style={styles.tableRow}>
            <Text style={styles.tableLabel}>Scenario selection methodology</Text>
            <Text style={styles.tableValue}>{dep.methodology_notes || 'Not provided'}</Text>
          </View>
          <View style={styles.tableRowLast}>
            <Text style={styles.tableLabel}>Assessment limitations</Text>
            <Text style={styles.tableValue}>{dep.methodology_limitations || 'Not provided'}</Text>
          </View>
        </View>
      </View>
    </View>
  )
}

// ─── Phase 5: Stakeholders ────────────────────────────────────────────────────

function StakeholdersSection({ stakeholders }: { stakeholders: FRIAPDFStakeholder[] }) {
  return (
    <View>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Phase 5 — Stakeholder Consultation</Text>
        <Text style={styles.sectionSubtitle}>{stakeholders.length} consultation{stakeholders.length !== 1 ? 's' : ''} recorded</Text>
      </View>
      {stakeholders.length === 0 && (
        <Text style={styles.bodyText}>No stakeholder consultations recorded.</Text>
      )}
      {stakeholders.map((s, i) => (
        <View key={i} style={styles.stakeholderCard}>
          <Text style={styles.stakeholderName}>
            {s.name}{s.organisation ? `  ·  ${s.organisation}` : ''}
          </Text>
          <Text style={styles.stakeholderMeta}>
            {STAKEHOLDER_CATEGORIES.find(c => c.value === s.category)?.label ?? s.category}
            {s.consultation_date ? `  ·  Consulted ${s.consultation_date}` : ''}
          </Text>
          {s.role_description && <Text style={styles.stakeholderMeta}>{s.role_description}</Text>}
          {s.feedback_summary && <Text style={styles.stakeholderFeedback}>{s.feedback_summary}</Text>}
          {s.input_incorporated && (
            <View style={{ flexDirection: 'row', marginTop: 2 }}>
              <Text style={{ fontSize: 7, color: '#9CA3AF', width: '32%' }}>Consultation influence:</Text>
              <Text style={[styles.stakeholderInfluence, { flex: 1 }]}>{s.input_incorporated}</Text>
            </View>
          )}
          <View style={{ flexDirection: 'row', marginTop: 2 }}>
            <Text style={{ fontSize: 7, color: '#9CA3AF', width: '32%' }}>Dissent / unresolved concerns:</Text>
            <Text style={[styles.stakeholderDissent, { flex: 1 }]}>{s.dissent_notes || 'None recorded'}</Text>
          </View>
        </View>
      ))}
    </View>
  )
}

// ─── Main document ────────────────────────────────────────────────────────────

function FRIAPDFDocument({ data }: { data: FRIAPDFData }) {
  return (
    <Document
      title={`FRIA — ${data.systemName}`}
      author="COMPASS OS"
      subject="Fundamental Rights Impact Assessment"
    >
      <CoverPage data={data} />
      <PageWrapper systemName={data.systemName} generatedDate={data.generatedDate}>
        {data.context && <ContextSection ctx={data.context} />}
        {data.scenarios.length > 0 && (
          <ScenariosSection scenarios={data.scenarios} mitigations={data.mitigations} />
        )}
        {data.deployment && <DeploymentSection dep={data.deployment} />}
        {data.deployment && <MonitoringSection dep={data.deployment} />}
        {data.stakeholders.length > 0 && (
          <StakeholdersSection stakeholders={data.stakeholders} />
        )}
      </PageWrapper>
    </Document>
  )
}

// ─── Export ───────────────────────────────────────────────────────────────────

export async function generateFRIAPDF(data: FRIAPDFData): Promise<Buffer> {
  return renderToBuffer(<FRIAPDFDocument data={data} />) as Promise<Buffer>
}
