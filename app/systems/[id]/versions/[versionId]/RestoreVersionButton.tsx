'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { restoreVersion } from '@/actions/versions'

interface Props {
  systemId: string
  versionNumber: number
  snapshot: Record<string, unknown>
}

export function RestoreVersionButton({ systemId, versionNumber, snapshot }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)

  async function handleRestore() {
    if (!confirm(`Restore version ${versionNumber} as a new draft? The current state will not be lost — this creates a new version.`)) return
    setLoading(true)
    try {
      await restoreVersion(systemId, versionNumber, snapshot)
      router.push(`/systems/${systemId}`)
      router.refresh()
    } catch {
      alert('Failed to restore version. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleRestore}
      disabled={loading}
      className="flex-shrink-0 px-3 py-1.5 text-xs font-medium bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 rounded-lg transition-colors disabled:opacity-50"
    >
      {loading ? 'Restoring…' : 'Restore as new draft'}
    </button>
  )
}
