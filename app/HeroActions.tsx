'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { loadDemoSystem } from '@/actions/demo'

export function HeroActions() {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState('')

  function handleDemo() {
    setError('')
    startTransition(async () => {
      try {
        const id = await loadDemoSystem('loandecide')
        router.push(`/systems/${id}`)
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Failed to load demo')
      }
    })
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/register"
          className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium rounded-lg transition-colors"
        >
          Register a new system
        </Link>
        <button
          onClick={handleDemo}
          disabled={isPending}
          className="px-5 py-2.5 border border-gray-600 hover:border-gray-400 text-gray-300 hover:text-white text-sm font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isPending ? 'Loading demo…' : 'Load demo: LoanDecide v2'}
        </button>
      </div>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
