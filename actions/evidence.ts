'use server'

import { supabase } from '@/lib/db/supabase'
import { calculateSystemMaturity } from '@/lib/utils'
import type { Layer } from '@/lib/data/compass-controls'

export async function toggleEvidence(id: string, checked: boolean) {
  await supabase.from('evidence').update({ checked, updated_at: new Date().toISOString() }).eq('id', id)
}

export async function updateEvidenceDate(id: string, last_tested: string) {
  await supabase.from('evidence').update({ last_tested, updated_at: new Date().toISOString() }).eq('id', id)
}

export async function updateEvidenceNotes(id: string, notes: string) {
  await supabase.from('evidence').update({ notes, updated_at: new Date().toISOString() }).eq('id', id)
}

export async function updateEvidenceFileUrl(id: string, file_url: string) {
  await supabase.from('evidence').update({ file_url, updated_at: new Date().toISOString() }).eq('id', id)
}

export async function removeEvidenceFile(id: string, fileKey: string) {
  await supabase.storage.from('evidence-files').remove([fileKey])
  await supabase.from('evidence').update({ file_url: null, updated_at: new Date().toISOString() }).eq('id', id)
}

export async function recordEvidenceFile(params: {
  ai_system_id: string
  control_id: string
  file_key: string
  file_name: string
}) {
  await supabase.from('evidence_files').insert({
    ai_system_id: params.ai_system_id,
    control_id: params.control_id,
    file_key: params.file_key,
    file_name: params.file_name,
    uploaded_by: 'anon',
  })
}

export async function getEvidenceSignedUrl(fileKey: string): Promise<string | null> {
  const { data, error } = await supabase.storage
    .from('evidence-files')
    .createSignedUrl(fileKey, 3600)
  if (error || !data) return null
  return data.signedUrl
}

export async function recalculateSystemMaturity(systemId: string) {
  const { data: system } = await supabase
    .from('systems')
    .select('layers')
    .eq('id', systemId)
    .single()

  if (!system) return

  const { data: items } = await supabase
    .from('evidence')
    .select('evidence_type, retest_frequency, checked, last_tested, layer, constituent')
    .eq('system_id', systemId)

  if (!items) return

  const maturity = calculateSystemMaturity(items, system.layers as Layer[])
  await supabase.from('systems').update({ maturity_score: maturity }).eq('id', systemId)
}
