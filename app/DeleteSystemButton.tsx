'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { deleteSystem } from '@/actions/systems'

export function DeleteSystemButton({ systemId, systemName }: { systemId: string; systemName: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleDelete(e: React.MouseEvent) {
    e.preventDefault() // don't navigate to the system
    if (!confirm(`Delete "${systemName}"? This cannot be undone.`)) return
    startTransition(async () => {
      await deleteSystem(systemId)
      router.refresh()
    })
  }

  return (
    <button
      onClick={handleDelete}
      disabled={isPending}
      title="Delete system"
      className="flex-shrink-0 p-1.5 text-gray-700 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors disabled:opacity-40"
    >
      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
          d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
      </svg>
    </button>
  )
}
