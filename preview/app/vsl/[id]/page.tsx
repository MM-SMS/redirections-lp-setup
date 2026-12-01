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
          ← Назад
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
  const ours = checkout.prelanderId
    ? result.catalog.prelanders.find((prelander) => prelander.id === checkout.prelanderId)
    : undefined
  const lines: PreviewLine[] = [
    {
      id: "checkout",
      name: checkout.label,
      href: checkout.finalUrl,
      kindLabel: "Checkout",
      hint: "Форма чекаута, снятая с VSL партнёра. На нашем VSL она скрыта, пока ролик не дойдёт до времени выше.",
    },
    {
      id: "partner",
      name: "Partner VSL",
      href: checkout.sourceVslUrl,
      kindLabel: "Partner VSL",
      hint: "Оригинальный VSL партнёра. С этой страницы взята форма чекаута.",
    },
    ...(ours
      ? [
          {
            id: ours.id,
            name: ours.name,
            href: `${origin}${ours.url}`,
            kindLabel: "Our VSL",
            hint: "Наш VSL на нашем домене. К этому чекауту относится только он, не весь каталог прелендеров.",
          },
        ]
      : []),
  ]
  const emptyNotes = ours ? [] : ["Our VSL is not set on this checkout."]

  return (
    <main className="page page-workspace">
      <RecordBoard
        title={checkout.label}
        recordId={checkout.id}
        mark={VSL_CHECKOUT_MARK}
        stats={`${ours ? 1 : 0} prelanders · 2 links`}
        summary={`Appears at ${formatShowAfter(checkout.showAfterSeconds)} · ${checkout.showAfterSeconds}s of video`}
        lines={lines}
        emptyNotes={emptyNotes}
      />
    </main>
  )
}
