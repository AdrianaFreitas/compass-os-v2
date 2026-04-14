import { notFound } from 'next/navigation'
import Link from 'next/link'
import { loadSystem } from '@/lib/versioning'
import { ISO42001Client } from './ISO42001Client'

export default async function ISO42001Page({ params }: { params: { id: string } }) {
  let systemData: Awaited<ReturnType<typeof loadSystem>> | null = null
  try {
    systemData = await loadSystem(params.id)
  } catch {
    notFound()
  }
  if (!systemData) notFound()

  const sys = systemData.snapshot.system
  const iso = systemData.snapshot.iso42001

  return (
    <div className="min-h-screen flex flex-col bg-gray-950 text-white">
      <nav className="border-b border-gray-800 px-6 py-4 flex items-center gap-4">
        <Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm">
          COMPASS OS
        </Link>
        <span className="text-gray-700">/</span>
        <Link href={`/systems/${params.id}`} className="text-gray-400 hover:text-white transition-colors text-sm truncate">
          {sys.name}
        </Link>
        <span className="text-gray-700">/</span>
        <span className="text-sm text-white font-medium">ISO 42001 AIMS</span>
        <span className="ml-auto">
          <span className="px-2 py-0.5 text-xs font-mono border border-blue-500/30 bg-blue-500/10 text-blue-400 rounded">
            ISO/IEC 42001:2023
          </span>
        </span>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto w-full px-6 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-1">AI Management System</h1>
          <p className="text-gray-400 text-sm max-w-2xl">
            ISO/IEC 42001:2023 Statement of Applicability and gap assessment for {sys.name}.
            All data is stored in the versioned snapshot — no duplicate entry.
          </p>
        </div>

        <ISO42001Client
          systemId={params.id}
          systemName={sys.name}
          versionId={systemData.versionId}
          initialIso={iso}
        />
      </main>
    </div>
  )
}
