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
import type { SystemSnapshot } from '@/lib/versioning'

type ISOSnapshot = SystemSnapshot['iso42001']

const styles = StyleSheet.create({
  page: { fontFamily: 'Helvetica', fontSize: 9, color: '#1a1a2e', backgroundColor: '#ffffff', paddingHorizontal: 48, paddingVertical: 44 },
  cover: { justifyContent: 'center', minHeight: '100%' },
  coverTitle: { fontSize: 26, fontFamily: 'Helvetica-Bold', color: '#1a202c', marginBottom: 6, lineHeight: 1.2 },
  coverSubtitle: { fontSize: 13, color: '#4338ca', marginBottom: 4 },
  coverSub2: { fontSize: 10, color: '#6b7280', marginBottom: 24 },
  coverMeta: { fontSize: 9, color: '#718096', marginTop: 4 },

  warningBox: { backgroundColor: '#fffbeb', borderWidth: 1, borderColor: '#fde68a', borderRadius: 6, padding: 12, marginVertical: 16 },
  warningTitle: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#92400e', marginBottom: 4 },
  warningText: { fontSize: 8.5, color: '#92400e', lineHeight: 1.5 },

  metricRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  metricCard: { flex: 1, borderRadius: 6, padding: 10, borderWidth: 1 },
  metricLabel: { fontSize: 7, color: '#9ca3af', marginBottom: 3, textTransform: 'uppercase', letterSpacing: 0.5 },
  metricValue: { fontSize: 18, fontFamily: 'Helvetica-Bold', marginBottom: 1 },
  metricSub: { fontSize: 7, color: '#9ca3af' },

  section: { marginBottom: 20 },
  sectionHeader: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: '#1a202c', borderBottomWidth: 1, borderBottomColor: '#e2e8f0', paddingBottom: 4, marginBottom: 10 },
  subHeader: { fontSize: 9, fontFamily: 'Helvetica-Bold', color: '#374151', marginTop: 10, marginBottom: 6 },
  body: { fontSize: 8.5, color: '#374151', lineHeight: 1.5, marginBottom: 4 },
  small: { fontSize: 7.5, color: '#6b7280', marginBottom: 2 },
  label: { fontSize: 7, color: '#9ca3af', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 2 },

  row: { flexDirection: 'row', gap: 8, alignItems: 'center', marginBottom: 3 },
  badge: { fontSize: 7, paddingHorizontal: 5, paddingVertical: 2, borderRadius: 3, borderWidth: 1 },

  entryBox: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 5, padding: 9, marginBottom: 8 },
  table: { borderWidth: 1, borderColor: '#e2e8f0', borderRadius: 4, marginBottom: 12, overflow: 'hidden' },
  tableHeader: { flexDirection: 'row', backgroundColor: '#f8fafc', borderBottomWidth: 1, borderBottomColor: '#e2e8f0' },
  tableRow: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
  tableCell: { padding: 5, fontSize: 7.5 },
  tableCellHeader: { padding: 5, fontSize: 7, fontFamily: 'Helvetica-Bold', color: '#6b7280' },

  footer: { position: 'absolute', bottom: 20, left: 48, right: 48, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerText: { fontSize: 7, color: '#9ca3af' },
  pageNum: { fontSize: 7, color: '#9ca3af' },
})

const IMPL_STATUS_LABELS: Record<string, string> = {
  implemented: 'Implemented',
  partial: 'Partial',
  planned: 'Planned',
  not_started: 'Not started',
}

const IMPL_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  implemented: { bg: '#f0fdf4', text: '#15803d', border: '#bbf7d0' },
  partial: { bg: '#fffbeb', text: '#b45309', border: '#fde68a' },
  planned: { bg: '#eff6ff', text: '#1d4ed8', border: '#bfdbfe' },
  not_started: { bg: '#f9fafb', text: '#6b7280', border: '#e5e7eb' },
}

function ImplBadge({ status }: { status: string }) {
  const c = IMPL_COLORS[status] ?? IMPL_COLORS.not_started
  return (
    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border }]}>
      <Text style={{ fontSize: 7, color: c.text }}>{IMPL_STATUS_LABELS[status] ?? status}</Text>
    </View>
  )
}

function Footer({ systemName }: { systemName: string }) {
  return (
    <View style={styles.footer} fixed>
      <Text style={styles.footerText}>COMPASS OS v2.0 | NIST AI RMF Correlated | 12 of 72 subcategories</Text>
      <Text style={styles.footerText}>{systemName}</Text>
      <Text style={styles.pageNum} render={({ pageNumber, totalPages }) => `${pageNumber} / ${totalPages}`} />
    </View>
  )
}

const NIST_FUNCTIONS = ['Govern', 'Map', 'Measure', 'Manage'] as const

interface Props {
  systemName: string
  generatedDate: string
  versionLabel: string
  iso: ISOSnapshot
}

function NISTDocument({ systemName, generatedDate, versionLabel, iso }: Props) {
  // Stats
  const subcategoriesWithFria = NIST_ISO_CROSSWALK.filter(r => r.friaRef).length
  const iso42001ControlsLinked = new Set(NIST_ISO_CROSSWALK.flatMap(r => r.iso42001Refs)).size

  // Get status of ISO 42001 controls linked to a NIST subcategory
  const getControlStatus = (controlId: string) => {
    const entry = iso.soa.find(e => e.control_id === controlId)
    return entry?.implementation_status ?? 'not_started'
  }

  return (
    <Document>
      {/* ── COVER ─────────────────────────────────────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.cover}>
          <Text style={styles.coverTitle}>NIST AI RMF{'\n'}Correlated Assessment</Text>
          <Text style={styles.coverSubtitle}>Aligned with ISO/IEC 42001:2023 and EU AI Act Art. 27</Text>
          <Text style={styles.coverSub2}>{systemName}</Text>
          <Text style={styles.coverMeta}>Generated: {generatedDate} | Version: {versionLabel}</Text>

          <View style={styles.warningBox}>
            <Text style={styles.warningTitle}>Scope of this report</Text>
            <Text style={styles.warningText}>
              This report covers 12 NIST AI RMF subcategories directly correlated with ISO 42001
              controls and FRIA obligations. Full NIST AI RMF assessment (72 subcategories) is
              a roadmap feature in COMPASS OS v3.0.
            </Text>
          </View>

          <View style={styles.metricRow}>
            <View style={[styles.metricCard, { backgroundColor: '#f0fdf4', borderColor: '#bbf7d0' }]}>
              <Text style={styles.metricLabel}>Functions covered</Text>
              <Text style={[styles.metricValue, { color: '#15803d' }]}>4</Text>
              <Text style={styles.metricSub}>Govern · Map · Measure · Manage</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#eff6ff', borderColor: '#bfdbfe' }]}>
              <Text style={styles.metricLabel}>Subcategories</Text>
              <Text style={[styles.metricValue, { color: '#1d4ed8' }]}>12</Text>
              <Text style={styles.metricSub}>of 72 total</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#faf5ff', borderColor: '#ddd6fe' }]}>
              <Text style={styles.metricLabel}>ISO 42001 linked</Text>
              <Text style={[styles.metricValue, { color: '#7c3aed' }]}>{iso42001ControlsLinked}</Text>
              <Text style={styles.metricSub}>unique controls</Text>
            </View>
            <View style={[styles.metricCard, { backgroundColor: '#f0fdfa', borderColor: '#99f6e4' }]}>
              <Text style={styles.metricLabel}>FRIA phases linked</Text>
              <Text style={[styles.metricValue, { color: '#0f766e' }]}>{subcategoriesWithFria}</Text>
              <Text style={styles.metricSub}>subcategories</Text>
            </View>
          </View>
        </View>
        <Footer systemName={systemName} />
      </Page>

      {/* ── SECTIONS 1–4: One per NIST Function ───────────────────────── */}
      {NIST_FUNCTIONS.map((fn, fnIdx) => {
        const subcategories = NIST_ISO_CROSSWALK.filter(r => r.nistFunction === fn)
        if (subcategories.length === 0) return null
        return (
          <Page key={fn} size="A4" style={styles.page}>
            <View style={styles.section}>
              <Text style={styles.sectionHeader}>
                {fnIdx + 1}. {fn} Function
              </Text>

              {subcategories.map(sub => (
                <View key={sub.nistId} style={styles.entryBox}>
                  <View style={styles.row}>
                    <Text style={[styles.body, { fontFamily: 'Helvetica-Bold', flex: 1 }]}>
                      {sub.nistId}
                    </Text>
                  </View>
                  <Text style={[styles.body, { marginBottom: 6 }]}>{sub.nistTitle}</Text>

                  <View style={styles.row}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>ISO 42001 Controls</Text>
                      {sub.iso42001Refs.map(ref => {
                        const ctrl = ISO42001_CONTROLS.find(c => c.id === ref)
                        const status = getControlStatus(ref)
                        return (
                          <View key={ref} style={[styles.row, { marginTop: 2 }]}>
                            <Text style={styles.small}>{ref}{ctrl ? ` — ${ctrl.title}` : ''}</Text>
                            <ImplBadge status={status} />
                          </View>
                        )
                      })}
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.label}>FRIA Reference</Text>
                      <Text style={styles.small}>{sub.friaRef ?? 'No direct FRIA link'}</Text>
                      <View style={{ marginTop: 8 }}>
                        <Text style={styles.label}>COMPASS Module</Text>
                        <Text style={styles.small}>{sub.compassRef}</Text>
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
            <Footer systemName={systemName} />
          </Page>
        )
      })}

      {/* ── SECTION 5: Coverage Summary Table ─────────────────────────── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.sectionHeader}>5. Coverage Summary</Text>
          <Text style={[styles.body, { marginBottom: 8 }]}>
            Status derived from ISO 42001 SoA implementation status. Green = implemented, Amber = partial or planned, Grey = not started.
          </Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              {['NIST Subcategory', 'ISO 42001', 'Status', 'FRIA Reference', 'Evidence Source'].map(h => (
                <View key={h} style={{ flex: h === 'NIST Subcategory' || h === 'FRIA Reference' || h === 'Evidence Source' ? 3 : 1 }}>
                  <Text style={styles.tableCellHeader}>{h}</Text>
                </View>
              ))}
            </View>
            {NIST_ISO_CROSSWALK.map(sub => {
              const statuses = sub.iso42001Refs.map(ref => getControlStatus(ref))
              const bestStatus = statuses.includes('implemented') ? 'implemented'
                : statuses.includes('partial') ? 'partial'
                : statuses.includes('planned') ? 'planned'
                : 'not_started'
              const c = IMPL_COLORS[bestStatus]
              return (
                <View key={sub.nistId} style={styles.tableRow}>
                  <View style={{ flex: 3 }}>
                    <Text style={styles.tableCell}>{sub.nistId}</Text>
                    <Text style={[styles.tableCell, { fontSize: 6.5, color: '#9ca3af' }]}>{sub.nistTitle}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.tableCell}>{sub.iso42001Refs.join(', ')}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={[styles.badge, { backgroundColor: c.bg, borderColor: c.border, margin: 4 }]}>
                      <Text style={{ fontSize: 7, color: c.text }}>{IMPL_STATUS_LABELS[bestStatus]}</Text>
                    </View>
                  </View>
                  <View style={{ flex: 3 }}>
                    <Text style={styles.tableCell}>{sub.friaRef ?? '—'}</Text>
                  </View>
                  <View style={{ flex: 3 }}>
                    <Text style={styles.tableCell}>{sub.compassRef}</Text>
                  </View>
                </View>
              )
            })}
          </View>
        </View>
        <Footer systemName={systemName} />
      </Page>
    </Document>
  )
}

export async function generateNISTPDF(
  systemName: string,
  generatedDate: string,
  versionLabel: string,
  iso: ISOSnapshot
) {
  return renderToBuffer(
    <NISTDocument
      systemName={systemName}
      generatedDate={generatedDate}
      versionLabel={versionLabel}
      iso={iso}
    />
  )
}
