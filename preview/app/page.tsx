import { CatalogBoard } from "./CatalogBoard"
import { Hint } from "./Hint"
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
    const landIds = new Set(catalog.catalog.prelanders.map((prelander) => prelander.id))
    for (const checkout of catalog.catalog.checkouts) {
      const hasOurVsl = Boolean(checkout.prelanderId && landIds.has(checkout.prelanderId))
      items.push({
        id: checkout.id,
        name: checkout.label,
        href: `/vsl/${encodeURIComponent(checkout.id)}`,
        kind: "vsl",
        kindLabel: "VSL checkout",
        prelanders: hasOurVsl ? 1 : 0,
        links: 2,
      })
    }
  } else {
    notices.push({ source: "VSL checkouts", error: catalog.error })
  }

  return (
    <main className="page page-wide">
      <div className="page-header">
        <div>
          <div className="title-row">
            <h1 className="page-title">Offers</h1>
            <Hint
              label="How this list works"
              text="A regular offer is its prelanders and affiliate links. A VSL checkout is separate: only our VSL, the partner VSL, and the checkout form from that VSL. Other prelanders are not part of it. Search matches name and id. Cards, list, and table show the same records."
            />
          </div>
          <p className="page-subtitle">Campaign offers and VSL checkouts. Search by name, then open one to preview it.</p>
        </div>
      </div>
      <CatalogBoard items={items} notices={notices} />
    </main>
  )
}
