'use client'

import { useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { exportSystemData, importSystemData } from '@/actions/demo'

interface ExportCounts {
  evidence: number
  evidenceChecked: number
  threatModel: number
  lexarch: number
  hasFria: boolean
}

interface Props {
  systemId: string
  systemName: string
  exportCounts: ExportCounts
}

export function ExportImportClient({ systemId, systemName, exportCounts }: Props) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()
  const [status, setStatus] = useState<{ type: 'error' | 'success'; message: string } | null>(null)
  const [showCounts, setShowCounts] = useState(false)

  function handleExport() {
    startTransition(async () => {
      try {
        const data = await exportSystemData(systemId)
        const json = JSON.stringify(data, null, 2)
        const blob = new Blob([json], { type: 'application/json' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        const slug = systemName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
        const date = new Date().toISOString().slice(0, 10)
        a.href = url
        a.download = `${slug}-${date}.json`
        a.click()
        URL.revokeObjectURL(url)
        setStatus({ type: 'success', message: 'Export downloaded.' })
        setShowCounts(false)
      } catch (e) {
        setStatus({ type: 'error', message: e instanceof Error ? e.message : 'Export failed' })
      }
    })
  }

  function handleImportClick() {
    fileInputRef.current?.click()
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => {
      try {
        const payload = JSON.parse(ev.target?.result as string)
        startTransition(async () => {
          try {
            const newId = await importSystemData(payload)
            router.push(`/systems/${newId}`)
          } catch (err) {
            setStatus({ type: 'error', message: err instanceof Error ? err.message : 'Import failed' })
          }
        })
      } catch {
        setStatus({ type: 'error', message: 'Invalid JSON file' })
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  // Build a short completeness summary for the tooltip
  const summaryParts: string[] = []
  summaryParts.push(`${exportCounts.evidenceChecked}/${exportCounts.evidence} evidence`)
  summaryParts.push(`${exportCounts.threatModel}/7 threat model`)
  if (exportCounts.lexarch > 0) summaryParts.push(`${exportCounts.lexarch} LexArch`)
  if (exportCounts.hasFria) summaryParts.push('FRIA')

  // Completeness score: all 7 TM answered + any evidence checked = amber; all + lexarch = green
  const isComplete =
    exportCounts.threatModel >= 7 &&
    exportCounts.evidenceChecked > 0 &&
    exportCounts.lexarch > 0
  const hasData = exportCounts.evidenceChecked > 0 || exportCounts.threatModel > 0
  const dotColor = isComplete
    ? 'bg-green-400'
    : hasData
    ? 'bg-amber-400'
    : 'bg-gray-600'

  return (
    <div className="flex items-center gap-2">
      {/* Export button with completeness indicator */}
      <div className="relative">
        <button
          onClick={() => setShowCounts(prev => !prev)}
          disabled={isPending}
          className="px-3 py-1.5 text-xs text-gray-300 hover:text-white border border-gray-700 hover:border-gray-500 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-50 transition-colors flex items-center gap-1.5"
        >
          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColor}`} />
          {isPending ? 'Working...' : 'Export JSON'}
        </button>

        {showCounts && (
          <div className="absolute right-0 top-full mt-1 z-10 bg-gray-900 border border-gray-700 rounded-lg p-3 min-w-[220px] shadow-xl">
            <p className="text-[10px] text-gray-500 uppercase tracking-wider mb-2">Export will include</p>
            <ul className="space-y-1">
              {summaryParts.map(part => (
                <li key={part} className="text-xs text-gray-300 flex items-center gap-1.5">
                  <span className="text-gray-600">·</span>
                  {part}
                </li>
              ))}
            </ul>
            <div className="mt-3 pt-2 border-t border-gray-800">
              <button
                onClick={handleExport}
                disabled={isPending}
                className="w-full px-2 py-1.5 text-xs font-medium bg-indigo-600 hover:bg-indigo-500 text-white rounded transition-colors disabled:opacity-50"
              >
                Download JSON
              </button>
            </div>
          </div>
        )}
      </div>

      <button
        onClick={handleImportClick}
        disabled={isPending}
        className="px-3 py-1.5 text-xs text-gray-300 hover:text-white border border-gray-700 hover:border-gray-500 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Importing...' : 'Import JSON'}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        className="hidden"
      />

      {status && (
        <span className={`text-xs ${status.type === 'error' ? 'text-red-400' : 'text-green-400'}`}>
          {status.message}
        </span>
      )}
    </div>
  )
}
