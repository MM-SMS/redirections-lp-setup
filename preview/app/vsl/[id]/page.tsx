import Link from "next/link"
import { headers } from "next/headers"
import { notFound } from "next/navigation"
import { colorForKey } from "../../../lib/avatarColor"
import { fetchVslCatalog, formatShowAfter, VSL_CHECKOUT_MARK } from "../../../lib/vslCatalog"
import CopyButton from "../../offers/[offer_id]/CopyButton"
import { PreviewStage } from "../../PreviewWindow"

export const dynamic = "force-dynamic"

export default async function VslOfferPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const result = await fetchVslCatalog()

  if (!result.ok) {
    return (
      <main className="page page-wide">
        <Link href="/" className="back-link">
          &larr; Back to offers
        </Link>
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
  const color = colorForKey(checkout.id)
  const lands = result.catalog.prelanders.map((prelander) => ({
    id: prelander.id,
    name: prelander.name,
    href: `${origin}${prelander.url}`,
  }))

  return (
    <main className="page page-wide">
      <Link href="/" className="back-link">
        &larr; Back to offers
      </Link>

      <div className="page-header">
        <div className="item-card-top" style={{ marginBottom: 8 }}>
          <span
            className="item-avatar"
            style={{ background: color.bg, color: color.fg, width: 48, height: 48, fontSize: 18 }}
          >
            {checkout.label.charAt(0).toUpperCase()}
          </span>
          <div>
            <h1 className="page-title" style={{ marginBottom: 2 }}>
              {checkout.label}
            </h1>
            <code style={{ fontSize: 12, color: "#9aa3b5" }}>{checkout.id}</code>
          </div>
        </div>
        <span className="mark-badge">{VSL_CHECKOUT_MARK}</span>
      </div>

      <PreviewStage
        checkoutHref={checkout.finalUrl}
        checkoutLabel={checkout.label}
        partnerHref={checkout.sourceVslUrl}
        lands={lands}
      />

      <div className="vsl-facts">
        <div className="detail-card">
          <span className="item-name">Partner VSL</span>
          <span className="detail-url" title={checkout.sourceVslUrl}>
            {checkout.sourceVslUrl}
          </span>
          <div className="detail-card-actions">
            <CopyButton value={checkout.sourceVslUrl} />
          </div>
        </div>
        <div className="detail-card">
          <span className="item-name">Final link</span>
          <span className="detail-url" title={checkout.finalUrl}>
            {checkout.finalUrl}
          </span>
          <div className="detail-card-actions">
            <CopyButton value={checkout.finalUrl} />
          </div>
        </div>
        <div className="detail-card">
          <span className="item-name">Appears at</span>
          <span className="item-meta" style={{ margin: "8px 0 0" }}>
            {formatShowAfter(checkout.showAfterSeconds)} · {checkout.showAfterSeconds}s of video
          </span>
        </div>
        <div className="detail-card">
          <span className="item-name">Checkout label</span>
          <span className="item-meta" style={{ margin: "8px 0 0" }}>
            {checkout.label}
          </span>
        </div>
      </div>
    </main>
  )
}
