import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { RecordBoard } from "../../RecordBoard"
import type { PreviewLine } from "../../../lib/board"
import { fetchOffers } from "../../../lib/offersApi"

export const dynamic = "force-dynamic"

export default async function OfferPage({ params }: { params: Promise<{ offer_id: string }> }) {
  const { offer_id } = await params
  const result = await fetchOffers()

  if (!result.ok) {
    return (
      <main className="page">
        <a href="/" className="back-link">
          ← Назад
        </a>
        <div className="empty-state">Couldn&apos;t load offers: {result.error}</div>
      </main>
    )
  }

  const offer = result.offers[offer_id]
  if (!offer) notFound()

  const headerList = await headers()
  const host = headerList.get("host") ?? ""
  const proto = headerList.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")
  const origin = `${proto}://${host}`
  const lines: PreviewLine[] = [
    ...offer.prelanders.items.map((prelander) => ({
      id: `prelander:${prelander.id}`,
      name: prelander.name,
      href: `${origin}/lp/${prelander.id}/index.html`,
      kindLabel: "Prelander",
      hint: "Прелендер на нашем домене. Справа открывается сама страница.",
    })),
    ...offer.affiliate_links.items.map((link, index) => ({
      id: `link:${index}:${link.code}`,
      name: link.name,
      href: link.url,
      kindLabel: "Affiliate link",
      note: link.code,
      hint: "Партнёрская ссылка. Превью показывает её в этом окне, Open открывает адрес как есть.",
    })),
  ]
  const emptyNotes = [
    offer.prelanders.status === "empty" ? offer.prelanders.message ?? "No prelanders." : "",
    offer.affiliate_links.status === "empty" ? offer.affiliate_links.message ?? "No affiliate links." : "",
  ].filter(Boolean)

  return (
    <main className="page page-workspace">
      <RecordBoard
        title={offer.offer_name}
        recordId={offer.offer_id}
        stats={`${offer.prelanders.count} prelanders · ${offer.affiliate_links.count} links`}
        lines={lines}
        emptyNotes={emptyNotes}
      />
    </main>
  )
}
