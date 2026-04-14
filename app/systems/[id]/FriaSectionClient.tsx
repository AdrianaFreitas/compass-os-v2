'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { optInFria } from '@/actions/fria'

interface BadgeConfig {
  label: string
  style: string
}

interface Props {
  systemId: string
  initialFriaOptedIn: boolean
  friaRequired: boolean
  threatBadge: BadgeConfig
  iso42001ImplementedCount: number
  iso42001AnyCount: number
  friaHasRecommendation: boolean
}

const MODULE_ICONS: Record<string, string> = {
  classify: '⚖️',
  matrix: '🗺️',
  lexarch: '📜',
  evidence: '✅',
  dossier: '📋',
}

const STATIC_MODULES = [
  { href: 'classify', label: 'Risk Classification', desc: 'EU AI Act tier + OWASP threat model' },
  { href: 'matrix', label: 'Jurisdiction Matrix', desc: 'EU · US · CN control overlap' },
  { href: 'lexarch', label: 'LexArch Compiler', desc: 'Map regulatory articles to controls' },
  { href: 'evidence', label: 'Evidence Checklist', desc: 'Maturity scoring across layers' },
  { href: 'dossier', label: 'Compliance Dossier', desc: 'Export regulator-ready PDF' },
]

export function FriaSectionClient({
  systemId,
  initialFriaOptedIn,
  friaRequired,
  threatBadge,
  iso42001ImplementedCount,
  iso42001AnyCount,
  friaHasRecommendation,
}: Props) {
  const [friaEnabled, setFriaEnabled] = useState(initialFriaOptedIn)
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  function handleOptIn() {
    // Optimistic update — card appears and callout disappears immediately
    setFriaEnabled(true)
    startTransition(async () => {
      await optInFria(systemId)
      router.refresh()
    })
  }

  return (
    <>
      {/* Module grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {STATIC_MODULES.map(m => (
          <Link
            key={m.href}
            href={`/systems/${systemId}/${m.href}`}
            className="group p-5 bg-gray-900 border border-gray-800 hover:border-indigo-500/50 rounded-xl transition-colors"
          >
            <div className="text-2xl mb-3">{MODULE_ICONS[m.href]}</div>
            <div className="font-medium text-white group-hover:text-indigo-400 transition-colors mb-1">
              {m.label}
            </div>
            <div className="text-xs text-gray-500 mb-2">{m.desc}</div>
            {m.href === 'classify' && (
              <span className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium ${threatBadge.style}`}>
                {threatBadge.label}
              </span>
            )}
          </Link>
        ))}

        {/* ISO 42001 card — always visible */}
        <Link
          href={`/systems/${systemId}/iso42001`}
          className="group p-5 bg-gray-900 border border-blue-500/30 hover:border-blue-500/60 rounded-xl transition-colors"
        >
          <div className="text-2xl mb-3">🏛️</div>
          <div className="font-medium text-white group-hover:text-blue-400 transition-colors mb-1">
            ISO 42001 AIMS
          </div>
          <div className="text-xs text-gray-500 mb-2">
            AI Management System · Gap assessment & SoA
          </div>
          {iso42001ImplementedCount >= 20 ? (
            <span className="inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium bg-green-500/10 border-green-500/30 text-green-400">
              {iso42001ImplementedCount} implemented
            </span>
          ) : iso42001AnyCount > 0 ? (
            <span className="inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium bg-amber-500/10 border-amber-500/30 text-amber-400">
              {iso42001AnyCount} in progress
            </span>
          ) : (
            <span className="inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium bg-gray-500/10 border-gray-500/30 text-gray-400">
              Not started
            </span>
          )}
        </Link>

        {/* FRIA card — appears optimistically on enable */}
        {friaEnabled && (
          <Link
            href={`/systems/${systemId}/fria`}
            className="group p-5 bg-gray-900 border border-rose-500/30 hover:border-rose-500/60 rounded-xl transition-colors"
          >
            <div className="text-2xl mb-3">⚖️</div>
            <div className="font-medium text-white group-hover:text-rose-400 transition-colors mb-1">
              FRIA
            </div>
            <div className="text-xs text-gray-500 mb-2">
              Fundamental Rights Impact Assessment · EU AI Act Art. 27
            </div>
            <span className="inline-block px-2 py-0.5 rounded-full border text-[10px] font-medium bg-rose-500/10 border-rose-500/30 text-rose-400">
              Art. 27
            </span>
          </Link>
        )}
      </div>

      {/* Three-framework status row */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {/* EU AI Act FRIA */}
        <div className={`p-3 rounded-lg border text-center ${friaHasRecommendation ? 'border-green-500/30 bg-green-500/5' : 'border-gray-700 bg-gray-900'}`}>
          <div className="text-xs text-gray-500 mb-1">EU AI Act</div>
          <div className={`text-sm font-semibold ${friaHasRecommendation ? 'text-green-400' : 'text-gray-500'}`}>
            FRIA
          </div>
          <div className={`text-[10px] mt-0.5 ${friaHasRecommendation ? 'text-green-500' : 'text-gray-600'}`}>
            {friaHasRecommendation ? 'Assessment complete' : friaEnabled ? 'In progress' : 'Not started'}
          </div>
        </div>

        {/* ISO 42001 */}
        <div className={`p-3 rounded-lg border text-center ${
          iso42001ImplementedCount >= 20
            ? 'border-green-500/30 bg-green-500/5'
            : iso42001AnyCount > 0
            ? 'border-amber-500/30 bg-amber-500/5'
            : 'border-gray-700 bg-gray-900'
        }`}>
          <div className="text-xs text-gray-500 mb-1">ISO/IEC 42001</div>
          <div className={`text-sm font-semibold ${
            iso42001ImplementedCount >= 20 ? 'text-green-400' : iso42001AnyCount > 0 ? 'text-amber-400' : 'text-gray-500'
          }`}>
            AIMS
          </div>
          <div className={`text-[10px] mt-0.5 ${
            iso42001ImplementedCount >= 20 ? 'text-green-500' : iso42001AnyCount > 0 ? 'text-amber-500' : 'text-gray-600'
          }`}>
            {iso42001ImplementedCount >= 20
              ? `${iso42001ImplementedCount} controls`
              : iso42001AnyCount > 0
              ? `${iso42001AnyCount} in progress`
              : 'Not started'}
          </div>
        </div>

        {/* NIST Correlated (mirrors ISO 42001) */}
        <div className={`p-3 rounded-lg border text-center ${
          iso42001ImplementedCount >= 20
            ? 'border-green-500/30 bg-green-500/5'
            : iso42001AnyCount > 0
            ? 'border-amber-500/30 bg-amber-500/5'
            : 'border-gray-700 bg-gray-900'
        }`}>
          <div className="text-xs text-gray-500 mb-1">NIST AI RMF</div>
          <div className={`text-sm font-semibold ${
            iso42001ImplementedCount >= 20 ? 'text-green-400' : iso42001AnyCount > 0 ? 'text-amber-400' : 'text-gray-500'
          }`}>
            Correlated
          </div>
          <div className={`text-[10px] mt-0.5 ${
            iso42001ImplementedCount >= 20 ? 'text-green-500' : iso42001AnyCount > 0 ? 'text-amber-500' : 'text-gray-600'
          }`}>
            {iso42001ImplementedCount >= 20
              ? '12/12 subcategories'
              : iso42001AnyCount > 0
              ? 'Partial coverage'
              : 'Not started'}
          </div>
        </div>
      </div>

      {/* FRIA callout — disappears the instant friaEnabled becomes true */}
      {!friaEnabled && friaRequired && (
        <div className="mt-6 p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 flex items-start gap-4">
          <div className="text-amber-400 text-xl flex-shrink-0">!</div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium text-amber-300 mb-1">
              Fundamental Rights Impact Assessment recommended
            </div>
            <p className="text-xs text-gray-400">
              EU AI Act Art. 27 requires deployers in high-risk sectors to conduct a FRIA before
              deployment. Enable it to assess impacts across 24 EU Charter rights.
            </p>
          </div>
          <button
            onClick={handleOptIn}
            disabled={pending}
            className="flex-shrink-0 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {pending ? 'Enabling…' : 'Enable FRIA'}
          </button>
        </div>
      )}
    </>
  )
}
