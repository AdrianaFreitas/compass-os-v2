'use server'

import { saveSystem } from '@/lib/versioning'

export async function restoreVersion(
  systemId: string,
  fromVersionNumber: number,
  snapshot: Record<string, unknown>
) {
  await saveSystem(
    systemId,
    snapshot,
    `Restored from version ${fromVersionNumber}`,
    'draft'
  )
}
