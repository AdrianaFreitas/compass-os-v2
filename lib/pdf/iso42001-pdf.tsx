import React from 'react'
import {
  Document,
  Page,
  View,
  Text,
  StyleSheet,
  renderToBuffer,
} from '@react-pdf/renderer'
import { ISO42001_CONTROLS, NIST_ISO_CROSSWALK } from '@/lib/data/iso42001-controls'
import { ISO42001_CLAUSES } from '@/lib/data/iso42001-clauses'
import type { SystemSnapshot } from '@/lib/versioning'

type ISOSnapshot = SystemSnapshot['iso42001']

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 9, color: '#1a1a2e', backgroundColor: '#ffffff', paddingHorizontal: 48, paddingVertical: 44 },
  cover: { justifyContent: 'center', minHeight: '100%' },
  coverStandard: { fontSize: 11, color: '#4a5568', marginBottom: 6 },
  coverTitle: { fontSize: 28, fontFamily: 'Helvetica-Bold', color: '#1a202c', marginBottom: 6, lineHeight: 1.2 },
  coverSubtitle: { fontSize: 14, color: '#3730a3', marginBottom: 24 },
  coverMeta: { fontSize: 9, color: '#718096', marginTop: 4 },
  metricRow: { flexDirection: 'row', gap: 10, marginTop: 24, marginBottom: 8 },
  metricCard: { flex: 1, borderRadius: 6, padding: 10, borderWidth: 1 },
  metricLabel: { fontSize: 7, color: '#9ca3af', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValue: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 1 },
  metricSub: { fontSize: 7, color: '#9ca3af' },

  section: { marginBottom: 20 },
  sectionHeader: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#1a202c', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 4, marginBottom: 10 },
  subHeader: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#374151', marginTop: 10, marginBottom: 4 },
  body: { fontSize: 8.5, color: '#374151', lineHeight: 1.5, marginBottom: 4 },
  small: { fontSize: 7.5, color: '#6b7280', marginBottom: 2 },
  label: { fontSize: 7, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.3 },

  row: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  badge: { fontSize: 7, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, borderWidth: 1 },

  table: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4, marginBottom: 12, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  tableCell: { padding: 5, fontSize: 7.5 },
  tableCellHeader: { padding: 5, fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#6b7280' },

  clauseBox: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4, padding: 8, marginBottom: 8 },
  controlBox: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4, padding: 7, marginBottom: 6 },

  footer: { position: 'absolute', bottom: 20, left: 48, right: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { fontSize: 7, color: '#9ca3af' },
  pageNum: { fontSize: 7, color: '#9ca3af' },
})

// ─── Badge helpers ────────────────────────────────────────────────────────────

const PDCA_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  Plan: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  Do: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  Check: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  Act: { bg: '#f0fdfa', text: '#0f766e', border: '#99f6e4' },
}

const STATUS_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  compliant: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  partial: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  non_compliant: { bg: '#fef2f2', text: '#dc2626', border: '#fecaca' },
  not_assessed: { bg: '#f9fafb', text: '#6b7280', border: '#e5e7eb' },
  implemented: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  partial_impl: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  planned: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  not_started: { bg: '#f9fafb', text: '#6b7280', border: '#e5e7eb' },
}

function getAnswersArray(answers: unknown, questions: string[]): string[] {
  if (Array.isArray(answers)) return answers
  if (answers && typeof answers === 'object') {
    return questions.map(q => (answers as Record<string, string>)[q] ?? '')
  }
  return []
}

function PDFBadge({ label, type }: { label: string; type: string }) {
  const c = STATUS_COLORS[type] ?? STATUS_COLORS.not_assessed
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={{ fontSize: 7, color: c.text }}>{label}</Text>
    </View>
  )
}

function PDCABadge({ phase }: { phase: string }) {
  const c = PDCA_COLORS[phase] ?? PDCA_COLORS.Plan
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={{ fontSize: 7, color: c.text }}>{phase}</Text>
    </View>
  )
}

function Footer({ systemName, version }: { systemName: string; version: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerText}>COMPASS OS v2.0 | ISO/IEC 42001:2023 AIMS Report | {version}</Text>
      <Text style={styles.footerText}>{systemName}</Text>
      <Text style={styles.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  )
}

// ─── Main document ────────────────────────────────────────────────────────────

interface Props {
  systemName: string
  generatedDate: string
  versionLabel: string
  iso: ISOSnapshot
}

function ISO42001Document({ systemName, generatedDate, versionLabel, iso }: Props) {
  const applicable = iso.soa.filter(e => e.applicable).length || ISO42001_CONTROLS.length
  const implemented = iso.soa.filter(e => e.applicable && e.implementation_status === 'implemented').length
  const clausesCompliant = iso.clauses.filter(e => e.status === 'compliant').length

  // Helper to find SoA entry
  const getSoAEntry = (controlId: string) =>
    iso.soa.find(e => e.control_id === controlId)

  const getClauseEntry = (clauseId: string) =>
    iso.clauses.find(e => e.clause_id === clauseId)

  // Group controls by section
  const sections = Array.from(new Set(ISO42001_CONTROLS.map(c => c.section)))

  return (
    <Document>
      {/* ── COVER PAGE ─────────────────────────────────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.cover}>
          <Text style={styles.coverStandard}>ISO/IEC 42001:2023 — AI Management System</Text>
          <Text style={styles.coverTitle}>AIMS Compliance Report</Text>
          <Text style={styles.coverSubtitle}>{systemName}</Text>
          <Text style={styles.coverMeta}>Generated: {generatedDate}</Text>
          <Text style={styles.coverMeta}>Version: {versionLabel}</Text>
          <Text style={styles.coverMeta}>Organisation role: {iso.org_role ?? 'Deployer'}</Text>

          <View style={styles.metricRow}>
            <View style={[styles.metricCard, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
              <Text style={styles.metricLabel}>Controls applicable</Text>
              <Text style={[styles.metricValue, { color: '#1d4ed8' }]}>{applicable}</Text>
              <Text style={styles.metricSub}>of {ISO42001_CONTROLS.length} total</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
              <Text style={styles.metricLabel}>Implemented</Text>
              <Text style={[styles.metricValue, { color: '#15803d' }]}>{implemented}</Text>
              <Text style={styles.metricSub}>fully implemented</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#fffbeb', borderColor: '#fde68a' }]}>
              <Text style={styles.metricLabel}>Clauses compliant</Text>
              <Text style={[styles.metricValue, { color: '#b45309' }]}>{clausesCompliant}</Text>
              <Text style={styles.metricSub}>of {ISO42001_CLAUSES.length} clauses</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#faf5ff', borderColor: '#ddd6fe' }]}>
              <Text style={styles.metricLabel}>AIMS maturity</Text>
              <Text style={[styles.metricValue, { color: '#7c3aed', fontSize: 12 }]}>{iso.aims_maturity ?? 'Initial'}</Text>
              <Text style={styles.metricSub}>{iso.scope_statement ? 'Scope defined' : 'Scope not yet defined'}</Text>
            </View>
          </View>
        </View>
        <Footer systemName={systemName} version={versionLabel} />
      </Page>

      {/* ── SECTION 1: AIMS Scope and Context ──────────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>1. AIMS Scope and Context</Text>

          <Text style={styles.label}>Scope Statement</Text>
          <Text style={styles.body}>{iso.scope_statement || 'Not yet defined.'}</Text>

          <View style={{ marginTop: 12 }}>
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Organisation Role</Text>
                <Text style={styles.body}>{iso.org_role ?? '—'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>AIMS Maturity</Text>
                <Text style={styles.body}>{iso.aims_maturity ?? '—'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Last Internal Audit</Text>
                <Text style={styles.body}>{iso.last_internal_audit ?? 'Not recorded'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Next Review Date</Text>
                <Text style={styles.body}>{iso.next_review_date ?? 'Not scheduled'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* ── SECTION 2: Clauses Gap Assessment ─────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>2. Clauses 4–10 Gap Assessment</Text>

          {ISO42001_CLAUSES.map(clause => {
            const entry = getClauseEntry(clause.id)
            const status = entry?.status ?? 'not_assessed'
            const statusLabel = status.replace('_', ' ').toUpperCase()

            return (
              <View key={clause.id} style={styles.clauseBox}>
                <View style={styles.row}>
                  <Text style={[styles.body, { fontFamily: 'Helvetica-Bold', flex: 1 }]}>
                    {clause.id} {clause.title}
                  </Text>
                  <PDCABadge phase={clause.pdcaPhase} />
                  <PDFBadge label={statusLabel} type={status} />
                </View>
                <Text style={styles.small}>{clause.description}</Text>

                {entry && (() => {
                  const answersArr = getAnswersArray(entry.answers, clause.questions)
                  return answersArr.some(a => a?.trim()) ? (
                    <View style={{ marginTop: 4 }}>
                      {clause.questions.map((q, i) =>
                        answersArr[i] ? (
                          <View key={i} style={{ marginTop: 3 }}>
                            <Text style={[styles.small, { color: '#9ca3af' }]}>Q: {q}</Text>
                            <Text style={styles.small}>A: {answersArr[i]}</Text>
                          </View>
                        ) : null
                      )}
                    </View>
                  ) : null
                })()}

                {entry?.evidence && (
                  <Text style={[styles.small, { marginTop: 3 }]}>Evidence: {entry.evidence}</Text>
                )}
              </View>
            )
          })}
        </View>
        <Footer systemName={systemName} version={versionLabel} />
      </Page>

      {/* ── SECTION 3: Statement of Applicability ──────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>3. Statement of Applicability (Annex A)</Text>

          {sections.map(section => {
            const controls = ISO42001_CONTROLS.filter(c => c.section === section)
            return (
              <View key={section} style={{ marginBottom: 10 }}>
                <Text style={[styles.subHeader, { fontSize: 8 }]}>
                  {section} — {controls[0].sectionTitle}
                </Text>
                <View style={styles.table}>
                  <View style={styles.tableHeader}>
                    {['Control', 'Title', 'Applicable', 'Inclusion Reason', 'Status', 'Owner'].map(h => (
                      <View key={h} style={[{ flex: h === 'Title' ? 3 : h === 'Control' ? 1 : 2 }]}>
                        <Text style={styles.tableCellHeader}>{h}</Text>
                      </View>
                    ))}
                  </View>
                  {controls.map(control => {
                    const entry = getSoAEntry(control.id)
                    const applicable = entry?.applicable ?? true
                    const status = entry?.implementation_status ?? 'not_started'
                    return (
                      <View key={control.id} style={[styles.tableRow, { opacity: applicable ? 1 : 0.5 }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.tableCell}>{control.id}</Text>
                        </View>
                        <View style={{ flex: 3 }}>
                          <Text style={styles.tableCell}>{control.title}</Text>
                        </View>
                        <View style={{ flex: 2 }}>
                          <Text style={[styles.tableCell, { color: applicable ? '#15803d' : '#dc2626' }]}>
                            {applicable ? 'Yes' : 'No'}
                          </Text>
                        </View>
                        <View style={{ flex: 2 }}>
                          <Text style={styles.tableCell}>{applicable ? (entry?.inclusion_reason ?? 'Business requirement') : '—'}</Text>
                        </View>
                        <View style={{ flex: 2 }}>
                          <Text style={styles.tableCell}>{applicable ? status.replace('_', ' ') : '—'}</Text>
                        </View>
                        <View style={{ flex: 2 }}>
                          <Text style={styles.tableCell}>{applicable ? (entry?.owner ?? '—') : '—'}</Text>
                        </View>
                      </View>
                    )
                  })}
                </View>
              </View>
            )
          })}
        </View>
        <Footer systemName={systemName} version={versionLabel} />
      </Page>

      {/* ── SECTION 4: Cross-Framework Coverage ────────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>4. Cross-Framework Coverage</Text>
          <Text style={styles.body}>
            Controls where ISO 42001 Annex A directly maps to NIST AI RMF subcategories or FRIA obligations.
          </Text>

          <View style={[styles.table, { marginTop: 8 }]}>
            <View style={styles.tableHeader}>
              {['ISO 42001 Control', 'NIST AI RMF', 'FRIA Reference', 'COMPASS Module'].map(h => (
                <View key={h} style={{ flex: 2 }}>
                  <Text style={styles.tableCellHeader}>{h}</Text>
                </View>
              ))}
            </View>
            {NIST_ISO_CROSSWALK.map(row => (
              <View key={row.nistId} style={styles.tableRow}>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tableCell}>{row.iso42001Refs.join(', ')}</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tableCell}>{row.nistId}</Text>
                  <Text style={[styles.tableCell, { fontSize: 6.5, color: '#9ca3af' }]}>{row.nistTitle}</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tableCell}>{row.friaRef ?? '—'}</Text>
                </View>
                <View style={{ flex: 2 }}>
                  <Text style={styles.tableCell}>{row.compassRef}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* ── SECTION 5: Evidence Index ────────────────────────────────── */}
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>5. Evidence Index</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              {['Control ID', 'Title', 'Evidence', 'Status'].map(h => (
                <View key={h} style={{ flex: h === 'Title' ? 3 : h === 'Evidence' ? 4 : 1 }}>
                  <Text style={styles.tableCellHeader}>{h}</Text>
                </View>
              ))}
            </View>
            {ISO42001_CONTROLS.map(control => {
              const entry = getSoAEntry(control.id)
              if (!entry?.applicable) return null
              const refs = entry.evidence_refs.filter(Boolean)
              return (
                <View key={control.id} style={styles.tableRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableCell}>{control.id}</Text>
                  </View>
                  <View style={{ flex: 3 }}>
                    <Text style={styles.tableCell}>{control.title}</Text>
                  </View>
                  <View style={{ flex: 4 }}>
                    <Text style={styles.tableCell}>
                      {refs.length > 0 ? refs.join(' | ') : control.evidenceExamples[0] + ' (example)'}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableCell}>{(entry.implementation_status ?? 'not_started').replace('_', ' ')}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>
        <Footer systemName={systemName} version={versionLabel} />
      </Page>
    </Document>
  )
}

// ─── Render helper ────────────────────────────────────────────────────────────

export async function generateISO42001PDF(
  systemName: string,
  generatedDate: string,
  versionLabel: string,
  iso: ISOSnapshot
) {
  return renderToBuffer(
    <ISO42001Document
      systemName={systemName}
      generatedDate={generatedDate}
      versionLabel={versionLabel}
      iso={iso}
    />
  )
}
