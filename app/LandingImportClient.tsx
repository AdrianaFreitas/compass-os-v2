'use client'

import { useRef, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { importSystemData } from '@/actions/demo'

export function LandingImportClient() {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isPending, startTransition] = useTransition()

  function handleClick() {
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
          } catch {
            // silent — keep UX simple on landing page
          }
        })
      } catch {
        // invalid JSON
      }
    }
    reader.readAsText(file)
    e.target.value = ''
  }

  return (
    <>
      <button
        onClick={handleClick}
        disabled={isPending}
        className="px-3 py-1.5 text-xs text-gray-400 hover:text-white border border-gray-700 hover:border-gray-500 rounded-lg bg-gray-900 hover:bg-gray-800 disabled:opacity-50 transition-colors"
      >
        {isPending ? 'Importing…' : 'Import system JSON'}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="application/json,.json"
        onChange={handleFileChange}
        className="hidden"
      />
    </>
  )
}
