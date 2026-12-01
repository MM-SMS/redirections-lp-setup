import { CatalogBoard } from "./CatalogBoard"
import type { CatalogItem } from "../lib/board"
import { fetchOffers } from "../lib/offersApi"
import { fetchVslCatalog } from "../lib/vslCatalog"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const [result, catalog] = await Promise.all([fetchOffers(), fetchVslCatalog()])
  const items: CatalogItem[] = []
  const notices: { source: string; error: string }[] = []

  if (result.ok) {
    for (const offer of Object.values(result.offers)) {
      items.push({
        id: offer.offer_id,
        name: offer.offer_name,
        href: `/offers/${encodeURIComponent(offer.offer_id)}`,
        kind: "offer",
        kindLabel: "Offer",
        prelanders: offer.prelanders.count,
        links: offer.affiliate_links.count,
      })
    }
  } else {
    notices.push({ source: "offers", error: result.error })
  }

  if (catalog.ok) {
    const lands = catalog.catalog.prelanders.length
    for (const checkout of catalog.catalog.checkouts) {
      items.push({
        id: checkout.id,
        name: checkout.label,
        href: `/vsl/${encodeURIComponent(checkout.id)}`,
        kind: "vsl",
        kindLabel: "VSL checkout",
        prelanders: lands,
        links: 1,
      })
    }
  } else {
    notices.push({ source: "VSL checkouts", error: catalog.error })
  }

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <h1 className="page-title">Offers</h1>
          <p className="page-subtitle">Campaign offers and VSL checkouts. Search by name, then open one to preview it.</p>
        </div>
      </div>
      <CatalogBoard items={items} notices={notices} />
    </main>
  )
}
