import { NextRequest, NextResponse } from 'next/server'
import { loadSystem, loadVersion } from '@/lib/versioning'
import { generateISO42001PDF } from '@/lib/pdf/iso42001-pdf'

export async function GET(
  request: NextRequest,
  { params }: { params: { systemId: string } }
) {
  const { systemId } = params
  const versionId = request.nextUrl.searchParams.get('versionId')

  let systemName: string
  let iso: Awaited<ReturnType<typeof loadSystem>>['snapshot']['iso42001']
  let versionLabel: string

  if (versionId) {
    let version: Awaited<ReturnType<typeof loadVersion>>
    try {
      version = await loadVersion(versionId)
    } catch {
      return NextResponse.json({ error: 'Version not found' }, { status: 404 })
    }
    if (version.systemId !== systemId) {
      return NextResponse.json({ error: 'Version does not belong to this system' }, { status: 400 })
    }
    systemName = version.snapshot.system.name
    iso = version.snapshot.iso42001
    versionLabel = `v${version.versionNumber}`
  } else {
    let current: Awaited<ReturnType<typeof loadSystem>>
    try {
      current = await loadSystem(systemId)
    } catch {
      return NextResponse.json({ error: 'System not found' }, { status: 404 })
    }
    systemName = current.snapshot.system.name
    iso = current.snapshot.iso42001
    versionLabel = `v${current.versionNumber}`
  }

  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric',
  })

  const pdfBuffer = await generateISO42001PDF(systemName, generatedDate, versionLabel, iso)

  const safeName = systemName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  const dateStr = new Date().toISOString().split('T')[0]
  const filename = `${safeName}-iso42001-${versionLabel}-${dateStr}.pdf`

  return new NextResponse(pdfBuffer as unknown as BodyInit, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
