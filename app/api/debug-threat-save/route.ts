import { supabase } from '@/lib/db/supabase'

export async function POST(request: Request) {
  const { systemId } = await request.json()

  // Try to write one test row directly
  const { data, error } = await supabase
    .from('threat_model')
    .upsert(
      {
        system_id: systemId,
        question_id: 'TM-TEST',
        answer: 'test-answer',
        notes: 'diagnostic test',
      },
      { onConflict: 'system_id,question_id' }
    )
    .select()

  return Response.json({
    success: !error,
    error: error?.message ?? null,
    errorCode: error?.code ?? null,
    errorDetails: error?.details ?? null,
    errorHint: error?.hint ?? null,
    insertedRow: data ?? null,
  })
}
