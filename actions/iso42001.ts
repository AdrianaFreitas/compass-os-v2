'use server'

import { loadSystem, saveSystem } from '@/lib/versioning'
import type { SystemSnapshot } from '@/lib/versioning'

type ISOSnapshot = SystemSnapshot['iso42001']

export async function saveISO42001(systemId: string, iso: ISOSnapshot) {
  const current = await loadSystem(systemId)
  const snapshot = current.snapshot as unknown as Record<string, unknown>

  await saveSystem(
    systemId,
    {
      ...snapshot,
      iso42001: iso,
    },
    'ISO 42001 AIMS saved'
  )
}
