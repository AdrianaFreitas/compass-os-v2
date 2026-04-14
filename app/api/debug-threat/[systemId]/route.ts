import { supabase } from '@/lib/db/supabase'

export async function GET(
  _request: Request,
  { params }: { params: { systemId: string } }
) {
  const { systemId } = params

  // Check 1: does the system exist?
  const { data: system, error: sysErr } = await supabase
    .from('systems')
    .select('id, name')
    .eq('id', systemId)
    .single()

  // Check 2: what rows exist in threat_model for this system?
  const { data: tmRows, error: tmErr } = await supabase
    .from('threat_model')
    .select('*')
    .eq('system_id', systemId)

  return Response.json({
    systemId,
    system: system ?? null,
    systemError: sysErr?.message ?? null,
    threatModelRows: tmRows ?? [],
    threatModelError: tmErr?.message ?? null,
    rowCount: tmRows?.length ?? 0,
  })
}
