import { fetchOffers } from "../lib/offersApi"
import { colorForKey } from "../lib/avatarColor"
import { fetchVslCatalog, formatShowAfter, VSL_CHECKOUT_MARK } from "../lib/vslCatalog"

export const dynamic = "force-dynamic"

export default async function HomePage() {
  const [result, catalog] = await Promise.all([fetchOffers(), fetchVslCatalog()])
  const offers = result.ok ? Object.values(result.offers) : []
  const checkouts = catalog.ok ? catalog.catalog.checkouts : []

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <h1 className="page-title">Offers</h1>
          <p className="page-subtitle">
            Live offers from CampaignsMng. Open an offer to preview its prelanders and affiliate
            links in a window, whether the page is ours or a partner URL. VSL checkout offers are
            marked <code>{VSL_CHECKOUT_MARK}</code>.
          </p>
        </div>
        {result.ok && <span className="count-badge">{result.offer_count} total</span>}
      </div>

      {!result.ok ? (
        <div className="empty-state">Couldn&apos;t load offers: {result.error}</div>
      ) : offers.length === 0 ? (
        <div className="empty-state">{result.message ?? "No offers yet."}</div>
      ) : (
        <div className="card-grid">
          {offers.map((offer) => {
            const color = colorForKey(offer.offer_id)
            return (
              <a key={offer.offer_id} className="item-card" href={`/offers/${offer.offer_id}`}>
                <div className="item-card-top">
                  <span className="item-avatar" style={{ background: color.bg, color: color.fg }}>
                    {offer.offer_name.charAt(0).toUpperCase()}
                  </span>
                  <span className="item-name">{offer.offer_name}</span>
                </div>
                <span className="item-meta">{offer.offer_id}</span>
                <div className="offer-counts">
                  <span className="tag">{offer.prelanders.count} prelanders</span>
                  <span className="tag">{offer.affiliate_links.count} links</span>
                </div>
              </a>
            )
          })}
        </div>
      )}

      <section className="section">
        <div className="page-header">
          <div>
            <h2 className="section-title">VSL checkout on partner</h2>
            <p className="page-subtitle">
              One prepared checkout per offer. The page shows our VSL, the partner VSL, and the
              checkout form.
            </p>
          </div>
          {catalog.ok && <span className="count-badge">{checkouts.length} total</span>}
        </div>

        {!catalog.ok ? (
          <div className="empty-state">Couldn&apos;t load VSL offers: {catalog.error}</div>
        ) : checkouts.length === 0 ? (
          <div className="empty-state">No prepared VSL checkouts yet.</div>
        ) : (
          <div className="card-grid">
            {checkouts.map((checkout) => {
              const color = colorForKey(checkout.id)
              return (
                <a key={checkout.id} className="item-card" href={`/vsl/${encodeURIComponent(checkout.id)}`}>
                  <div className="item-card-top">
                    <span className="item-avatar" style={{ background: color.bg, color: color.fg }}>
                      {checkout.label.charAt(0).toUpperCase()}
                    </span>
                    <span className="item-name">{checkout.label}</span>
                  </div>
                  <span className="item-meta">{checkout.id}</span>
                  <div className="offer-counts">
                    <span className="mark-badge">{VSL_CHECKOUT_MARK}</span>
                    <span className="tag">{formatShowAfter(checkout.showAfterSeconds)}</span>
                  </div>
                </a>
              )
            })}
          </div>
        )}
      </section>
    </main>
  )
}
