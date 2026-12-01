import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { RecordBoard } from "../../RecordBoard"
import type { PreviewLine } from "../../../lib/board"
import { fetchVslCatalog, formatShowAfter, VSL_CHECKOUT_MARK } from "../../../lib/vslCatalog"

export const dynamic = "force-dynamic"

export default async function VslOfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const result = await fetchVslCatalog()

  if (!result.ok) {
    return (
      <main className="page">
        <a href="/" className="back-link">
          ← Back to offers
        </a>
        <div className="empty-state">Couldn&apos;t load VSL offers: {result.error}</div>
      </main>
    )
  }

  const checkout = result.catalog.checkouts.find((item) => item.id === id)
  if (!checkout) notFound()

  const headerList = await headers()
  const host = headerList.get("host") ?? ""
  const proto = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  const origin = `${proto}://${host}`
  const lines: PreviewLine[] = [
    {
      id: "final",
      name: checkout.label,
      href: checkout.finalUrl,
      kindLabel: "Final link",
    },
    {
      id: "partner",
      name: "Partner VSL",
      href: checkout.sourceVslUrl,
      kindLabel: "Partner VSL",
    },
    ...result.catalog.prelanders.map((prelander) => ({
      id: prelander.id,
      name: prelander.name,
      href: `${origin}${prelander.url}`,
      kindLabel: "Our VSL",
    })),
  ]

  return (
    <main className="page page-workspace">
      <RecordBoard
        title={checkout.label}
        recordId={checkout.id}
        mark={VSL_CHECKOUT_MARK}
        stats={`${result.catalog.prelanders.length} prelanders · 1 link`}
        summary={`Appears at ${formatShowAfter(checkout.showAfterSeconds)} · ${checkout.showAfterSeconds}s of video`}
        lines={lines}
      />
    </main>
  )
}
