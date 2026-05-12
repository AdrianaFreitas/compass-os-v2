'use client'

import { useState, useCallback } from 'react'
import { ISO42001_CONTROLS } from '@/lib/data/iso42001-controls'
import { ISO42001_CLAUSES } from '@/lib/data/iso42001-clauses'
import { saveISO42001 } from '@/actions/iso42001'
import type { SystemSnapshot } from '@/lib/versioning'

type ISOSnapshot = SystemSnapshot['iso42001']
type SoAEntry = ISOSnapshot['soa'][number]
type ClauseEntry = ISOSnapshot['clauses'][number]

const PDCA_STYLES: Record<string, string> = {
  Plan: 'bg-blue-500/10 border-blue-500/30 text-blue-400',
  Do: 'bg-green-500/10 border-green-500/30 text-green-400',
  Check: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  Act: 'bg-teal-500/10 border-teal-500/30 text-teal-400',
}

const STATUS_STYLES: Record<string, string> = {
  compliant: 'bg-green-500/10 border-green-500/30 text-green-400',
  partial: 'bg-amber-500/10 border-amber-500/30 text-amber-400',
  non_compliant: 'bg-red-500/10 border-red-500/30 text-red-400',
  not_assessed: 'bg-gray-800 border-gray-700 text-gray-500',
}

const IMPL_STYLES: Record<string, string> = {
  implemented: 'bg-green-500/10 text-green-400',
  partial: 'bg-amber-500/10 text-amber-400',
  planned: 'bg-blue-500/10 text-blue-400',
  not_started: 'bg-gray-800 text-gray-500',
}

// Handles both storage formats:
//   array (native component format):  ["answer 1", "answer 2"]
//   object (snapshot from DB script): { "question text": "answer text" }
function normalizeAnswers(answers: unknown, questions: string[]): string[] {
  if (Array.isArray(answers)) return answers
  if (answers && typeof answers === 'object') {
    return questions.map(q => (answers as Record<string, string>)[q] ?? '')
  }
  return questions.map(() => '')
}

function buildDefaultSoA(): SoAEntry[] {
  return ISO42001_CONTROLS.map(c => ({
    control_id: c.id,
    applicable: true,
    inclusion_reason: 'Business requirement',
    implementation_status: 'not_started' as const,
    owner: null,
    evidence_refs: [],
    notes: null,
  }))
}

function buildDefaultClauses(): ClauseEntry[] {
  return ISO42001_CLAUSES.map(c => ({
    clause_id: c.id,
    status: 'not_assessed' as const,
    answers: c.questions.map(() => ''),
    evidence: null,
    notes: null,
  }))
}

interface Props {
  systemId: string
  systemName: string
  versionId: string
  initialIso: ISOSnapshot
}

export function ISO42001Client({ systemId, initialIso }: Props) {
  const [activeTab, setActiveTab] = useState<'clauses' | 'soa' | 'summary'>('clauses')
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  // Initialise SoA — pre-populate if empty
  const [soa, setSoa] = useState<SoAEntry[]>(() =>
    initialIso.soa.length > 0 ? initialIso.soa : buildDefaultSoA()
  )

  // Initialise clauses — pre-populate if empty.
  // Normalise answers from either object or array format (DB may store either).
  const [clauses, setClauses] = useState<ClauseEntry[]>(() =>
    initialIso.clauses.length > 0
      ? ISO42001_CLAUSES.map(c => {
          const found = initialIso.clauses.find(x => x.clause_id === c.id)
          return found
            ? { ...found, answers: normalizeAnswers(found.answers, c.questions) }
            : {
                clause_id: c.id,
                status: 'not_assessed' as const,
                answers: c.questions.map(() => ''),
                evidence: null,
                notes: null,
              }
        })
      : buildDefaultClauses()
  )

  const [scopeStatement, setScopeStatement] = useState(initialIso.scope_statement ?? '')
  const [orgRole, setOrgRole] = useState(initialIso.org_role ?? 'deployer')
  const [aimsMaturity, setAimsMaturity] = useState(initialIso.aims_maturity ?? 'Initial')
  const [lastAudit, setLastAudit] = useState(initialIso.last_internal_audit ?? '')
  const [nextReview, setNextReview] = useState(initialIso.next_review_date ?? '')

  const updateSoa = useCallback((controlId: string, field: keyof SoAEntry, value: unknown) => {
    setSoa(prev => prev.map(e =>
      e.control_id === controlId ? { ...e, [field]: value } : e
    ))
  }, [])

  const updateClause = useCallback((clauseId: string, field: keyof ClauseEntry, value: unknown) => {
    setClauses(prev => prev.map(e =>
      e.clause_id === clauseId ? { ...e, [field]: value } : e
    ))
  }, [])

  const updateClauseAnswer = useCallback((clauseId: string, idx: number, value: string) => {
    setClauses(prev => prev.map(e => {
      if (e.clause_id !== clauseId) return e
      const answers = [...e.answers]
      answers[idx] = value
      return { ...e, answers }
    }))
  }, [])

  async function handleSave() {
    setSaving(true)
    try {
      await saveISO42001(systemId, {
        scope_statement: scopeStatement || null,
        org_role: orgRole as ISOSnapshot['org_role'],
        aims_maturity: aimsMaturity || null,
        last_internal_audit: lastAudit || null,
        next_review_date: nextReview || null,
        soa,
        clauses,
      })
      setSaved(true)
      setTimeout(() => setSaved(false), 3000)
    } finally {
      setSaving(false)
    }
  }

  // Stats
  const applicable = soa.filter(e => e.applicable).length
  const implemented = soa.filter(e => e.applicable && e.implementation_status === 'implemented').length
  const clausesCompliant = clauses.filter(e => e.status === 'compliant').length

  // Group SoA by section
  const sections = Array.from(new Set(ISO42001_CONTROLS.map(c => c.section)))

  return (
    <div className="space-y-6">
      {/* Stats strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-xl border border-blue-500/30 bg-blue-500/10">
          <div className="text-xs text-gray-500 mb-1">Controls applicable</div>
          <div className="text-2xl font-bold text-blue-400">{applicable}</div>
          <div className="text-xs text-gray-500">of {ISO42001_CONTROLS.length}</div>
        </div>
        <div className="p-4 rounded-xl border border-green-500/30 bg-green-500/10">
          <div className="text-xs text-gray-500 mb-1">Implemented</div>
          <div className="text-2xl font-bold text-green-400">{implemented}</div>
          <div className="text-xs text-gray-500">controls fully implemented</div>
        </div>
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10">
          <div className="text-xs text-gray-500 mb-1">Clauses compliant</div>
          <div className="text-2xl font-bold text-amber-400">{clausesCompliant}</div>
          <div className="text-xs text-gray-500">of {ISO42001_CLAUSES.length}</div>
        </div>
        <div className="p-4 rounded-xl border border-gray-700 bg-gray-900">
          <div className="text-xs text-gray-500 mb-1">AIMS maturity</div>
          <div className="text-sm font-bold text-white">{aimsMaturity}</div>
          <div className="text-xs text-gray-500">{orgRole}</div>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 border-b border-gray-800">
        {([
          { id: 'clauses', label: 'Clauses 4–10 Gap Assessment' },
          { id: 'soa', label: 'Statement of Applicability' },
          { id: 'summary', label: 'AIMS Summary' },
        ] as const).map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px ${
              activeTab === tab.id
                ? 'border-blue-500 text-white'
                : 'border-transparent text-gray-500 hover:text-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ── TAB 1: Clauses 4–10 Gap Assessment ─────────────────────────────── */}
      {activeTab === 'clauses' && (
        <div className="space-y-4">
          {ISO42001_CLAUSES.map(clause => {
            const entry = clauses.find(e => e.clause_id === clause.id) ?? {
              clause_id: clause.id, status: 'not_assessed' as const, answers: clause.questions.map(() => ''), evidence: null, notes: null,
            }
            return (
              <div key={clause.id} className="bg-gray-900 border border-gray-800 rounded-xl p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-mono text-gray-500">{clause.id}</span>
                      <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${PDCA_STYLES[clause.pdcaPhase]}`}>
                        {clause.pdcaPhase}
                      </span>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded border ${STATUS_STYLES[entry.status]}`}>
                        {entry.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <h3 className="font-semibold text-white">{clause.title}</h3>
                    <p className="text-xs text-gray-500 mt-0.5">{clause.description}</p>
                  </div>
                  <select
                    value={entry.status}
                    onChange={e => updateClause(clause.id, 'status', e.target.value)}
                    className="bg-gray-800 border border-gray-700 text-white text-xs rounded px-2 py-1 flex-shrink-0"
                  >
                    <option value="not_assessed">Not assessed</option>
                    <option value="compliant">Compliant</option>
                    <option value="partial">Partial</option>
                    <option value="non_compliant">Non-compliant</option>
                  </select>
                </div>

                <div className="space-y-3">
                  {clause.questions.map((q, i) => (
                    <div key={i}>
                      <label className="block text-xs text-gray-400 mb-1">{q}</label>
                      <textarea
                        rows={2}
                        value={entry.answers[i] ?? ''}
                        onChange={e => updateClauseAnswer(clause.id, i, e.target.value)}
                        placeholder="Answer / evidence reference…"
                        className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-600 resize-y focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                  ))}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Evidence reference</label>
                      <input
                        type="text"
                        value={entry.evidence ?? ''}
                        onChange={e => updateClause(clause.id, 'evidence', e.target.value || null)}
                        placeholder="Document title or URL…"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Notes</label>
                      <input
                        type="text"
                        value={entry.notes ?? ''}
                        onChange={e => updateClause(clause.id, 'notes', e.target.value || null)}
                        placeholder="Optional notes…"
                        className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── TAB 2: Statement of Applicability ───────────────────────────────── */}
      {activeTab === 'soa' && (
        <div className="space-y-6">
          {sections.map(section => {
            const controls = ISO42001_CONTROLS.filter(c => c.section === section)
            const sectionTitle = controls[0].sectionTitle
            return (
              <div key={section}>
                <h2 className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-3">
                  {section} — {sectionTitle}
                </h2>
                <div className="space-y-3">
                  {controls.map(control => {
                    const entry = soa.find(e => e.control_id === control.id) ?? {
                      control_id: control.id, applicable: true, inclusion_reason: null,
                      implementation_status: 'not_started' as const, owner: null, evidence_refs: [], notes: null,
                    }
                    return (
                      <div key={control.id} className={`rounded-xl border p-4 ${entry.applicable ? 'bg-gray-900 border-gray-800' : 'bg-gray-950 border-gray-800/50 opacity-60'}`}>
                        <div className="flex items-start gap-3">
                          <input
                            type="checkbox"
                            checked={entry.applicable}
                            onChange={e => updateSoa(control.id, 'applicable', e.target.checked)}
                            className="mt-0.5 accent-blue-500 flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap mb-1">
                              <span className="text-xs font-mono text-gray-500">{control.id}</span>
                              <span className={`px-1.5 py-0.5 text-[10px] font-medium rounded border ${PDCA_STYLES[control.pdcaPhase]}`}>
                                {control.pdcaPhase}
                              </span>
                              {control.nistairmf.slice(0, 2).map(n => (
                                <span key={n} className="px-1.5 py-0.5 text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded">
                                  {n}
                                </span>
                              ))}
                              {control.friaRef && (
                                <span className="px-1.5 py-0.5 text-[10px] bg-teal-500/10 text-teal-400 border border-teal-500/20 rounded">
                                  FRIA
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-semibold text-white">{control.title}</h3>
                            <p className="text-xs text-gray-500 mt-0.5">{control.description}</p>
                            {control.friaRef && (
                              <p className="text-xs text-teal-400/70 mt-1">↳ {control.friaRef}</p>
                            )}
                          </div>
                          {entry.applicable && (
                            <span className={`px-2 py-0.5 text-xs rounded flex-shrink-0 ${IMPL_STYLES[entry.implementation_status]}`}>
                              {entry.implementation_status.replace('_', ' ')}
                            </span>
                          )}
                        </div>

                        {entry.applicable && (
                          <div className="mt-4 pl-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Inclusion reason</label>
                              <select
                                value={entry.inclusion_reason ?? 'Business requirement'}
                                onChange={e => updateSoa(control.id, 'inclusion_reason', e.target.value)}
                                className="w-full bg-gray-800 border border-gray-700 text-white text-xs rounded px-2 py-1.5"
                              >
                                <option>Business requirement</option>
                                <option>Risk assessment result</option>
                                <option>Legal obligation</option>
                                <option>Contractual obligation</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Implementation status</label>
                              <select
                                value={entry.implementation_status}
                                onChange={e => updateSoa(control.id, 'implementation_status', e.target.value as SoAEntry['implementation_status'])}
                                className="w-full bg-gray-800 border border-gray-700 text-white text-xs rounded px-2 py-1.5"
                              >
                                <option value="not_started">Not started</option>
                                <option value="planned">Planned</option>
                                <option value="partial">Partially implemented</option>
                                <option value="implemented">Fully implemented</option>
                              </select>
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Owner</label>
                              <input
                                type="text"
                                value={entry.owner ?? ''}
                                onChange={e => updateSoa(control.id, 'owner', e.target.value || null)}
                                placeholder="Role or name…"
                                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                              />
                            </div>
                            <div>
                              <label className="block text-xs text-gray-500 mb-1">Notes</label>
                              <input
                                type="text"
                                value={entry.notes ?? ''}
                                onChange={e => updateSoa(control.id, 'notes', e.target.value || null)}
                                placeholder="Optional notes…"
                                className="w-full bg-gray-800 border border-gray-700 rounded px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className="block text-xs text-gray-500 mb-1">Evidence references</label>
                              <div className="space-y-1">
                                {(entry.evidence_refs.length > 0 ? entry.evidence_refs : ['']).map((ref, i) => (
                                  <div key={i} className="flex gap-2">
                                    <input
                                      type="text"
                                      value={ref}
                                      onChange={e => {
                                        const refs = [...(entry.evidence_refs.length > 0 ? entry.evidence_refs : [''])]
                                        refs[i] = e.target.value
                                        updateSoa(control.id, 'evidence_refs', refs.filter(Boolean))
                                      }}
                                      placeholder={control.evidenceExamples[0] ?? 'Evidence document…'}
                                      className="flex-1 bg-gray-800 border border-gray-700 rounded px-3 py-1 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-blue-500/50"
                                    />
                                    {i === (entry.evidence_refs.length || 1) - 1 && (
                                      <button
                                        onClick={() => updateSoa(control.id, 'evidence_refs', [...entry.evidence_refs, ''])}
                                        className="text-xs text-gray-500 hover:text-white px-2"
                                      >+</button>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* ── TAB 3: AIMS Summary ─────────────────────────────────────────────── */}
      {activeTab === 'summary' && (
        <div className="space-y-6">
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 space-y-4">
            <h2 className="text-sm font-semibold text-white">AIMS Configuration</h2>

            <div>
              <label className="block text-xs text-gray-500 mb-1">Scope statement</label>
              <textarea
                rows={3}
                value={scopeStatement}
                onChange={e => setScopeStatement(e.target.value)}
                placeholder="Define the boundaries and applicability of the AIMS…"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-600 resize-y focus:outline-none focus:border-blue-500/50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Organisation role</label>
                <select
                  value={orgRole}
                  onChange={e => setOrgRole(e.target.value as 'provider' | 'deployer' | 'both')}
                  className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded px-3 py-1.5"
                >
                  <option value="provider">Provider</option>
                  <option value="deployer">Deployer</option>
                  <option value="both">Both</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">AIMS maturity</label>
                <select
                  value={aimsMaturity}
                  onChange={e => setAimsMaturity(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded px-3 py-1.5"
                >
                  <option>Initial</option>
                  <option>Developing</option>
                  <option>Defined</option>
                  <option>Managed</option>
                  <option>Optimising</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Last internal audit</label>
                <input
                  type="date"
                  value={lastAudit}
                  onChange={e => setLastAudit(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded px-3 py-1.5"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Next review date</label>
                <input
                  type="date"
                  value={nextReview}
                  onChange={e => setNextReview(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 text-white text-sm rounded px-3 py-1.5"
                />
              </div>
            </div>
          </div>

          {/* Read-only computed stats */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">Controls applicable</div>
              <div className="text-2xl font-bold text-white">{applicable} <span className="text-sm text-gray-600">/ {ISO42001_CONTROLS.length}</span></div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">Controls implemented</div>
              <div className="text-2xl font-bold text-green-400">{implemented}</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
              <div className="text-xs text-gray-500 mb-1">Clauses compliant</div>
              <div className="text-2xl font-bold text-amber-400">{clausesCompliant} <span className="text-sm text-gray-600">/ {ISO42001_CLAUSES.length}</span></div>
            </div>
          </div>

          {/* Export button */}
          <a
            href={`/api/iso42001-report/${systemId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600/80 hover:bg-blue-600 text-white text-sm font-medium rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
            </svg>
            Export ISO 42001 Audit Pack
          </a>
        </div>
      )}

      {/* Save bar */}
      <div className="flex items-center gap-3 pt-4 border-t border-gray-800">
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save AIMS data'}
        </button>
        <p className="text-xs text-gray-600">Creates a new version snapshot — all changes are preserved.</p>
      </div>
    </div>
  )
}
