'use server'

import { supabase } from '@/lib/db/supabase'
import { syncSnapshot } from '@/lib/versioning'

export async function saveThreatAnswers(
  systemId: string,
  answers: Record<string, { answer: string; notes: string }>
): Promise<void> {
  // Delete all existing answers for this system in one go, then re-insert.
  const { error: deleteError } = await supabase
    .from('threat_model')
    .delete()
    .eq('system_id', systemId)

  if (deleteError) throw new Error(`Failed to clear existing answers: ${deleteError.message}`)

  // Only insert rows that have a non-empty answer
  const rows = Object.entries(answers)
    .filter(([, { answer }]) => answer.trim().length > 0)
    .map(([question_id, { answer, notes }]) => ({
      system_id: systemId,
      question_id,
      answer: answer.trim(),
      notes: notes.trim(),
    }))

  if (rows.length > 0) {
    const { error: insertError } = await supabase
      .from('threat_model')
      .insert(rows)

    if (insertError) throw new Error(`Failed to save answers: ${insertError.message}`)
  }

  // Create a new versioned snapshot capturing the updated threat model + all current state
  await syncSnapshot(systemId, 'Threat model saved')
}
