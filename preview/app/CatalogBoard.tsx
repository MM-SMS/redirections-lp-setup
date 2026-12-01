"use client"

import { useMemo, useState } from "react"
import { colorForKey } from "../lib/avatarColor"
import type { CatalogItem } from "../lib/board"

type View = "cards" | "list" | "table"
type SortKey = "name" | "kind" | "prelanders" | "links"
type Direction = "asc" | "desc"
type KindFilter = "all" | "offer" | "vsl"

const SORTS: { key: SortKey; label: string }[] = [
  { key: "name", label: "Name" },
  { key: "kind", label: "Type" },
  { key: "prelanders", label: "Prelanders" },
  { key: "links", label: "Links" },
]

function compare(a: CatalogItem, b: CatalogItem, key: SortKey): number {
  if (key === "name") return a.name.localeCompare(b.name)
  if (key === "kind") return a.kindLabel.localeCompare(b.kindLabel) || a.name.localeCompare(b.name)
  if (key === "prelanders") return a.prelanders - b.prelanders || a.name.localeCompare(b.name)
  return a.links - b.links || a.name.localeCompare(b.name)
}

function KindChip({ item }: { item: CatalogItem }) {
  const title =
    item.kind === "vsl"
      ? "vsl_checkout_partner: our VSL, the partner VSL, and one checkout form"
      : "A regular offer from CampaignsMng"
  return (
    <span className={item.kind === "vsl" ? "mark-badge" : "tag"} title={title}>
      {item.kindLabel}
    </span>
  )
}

export function CatalogBoard({
  items,
  notices,
}: {
  items: CatalogItem[]
  notices: { source: string; error: string }[]
}) {
  const [query, setQuery] = useState("")
  const [view, setView] = useState<View>("cards")
  const [kind, setKind] = useState<KindFilter>("all")
  const [sortKey, setSortKey] = useState<SortKey>("name")
  const [direction, setDirection] = useState<Direction>("asc")

  const searched = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return items
    return items.filter((item) => `${item.name} ${item.id}`.toLowerCase().includes(needle))
  }, [items, query])

  const visible = useMemo(() => {
    const filtered = kind === "all" ? searched : searched.filter((item) => item.kind === kind)
    const sorted = [...filtered].sort((a, b) => compare(a, b, sortKey))
    return direction === "asc" ? sorted : sorted.reverse()
  }, [searched, kind, sortKey, direction])

  function chooseSort(next: SortKey) {
    if (next === sortKey) {
      setDirection((current) => (current === "asc" ? "desc" : "asc"))
      return
    }
    setSortKey(next)
    setDirection(next === "prelanders" || next === "links" ? "desc" : "asc")
  }

  const offerCount = searched.filter((item) => item.kind === "offer").length
  const vslCount = searched.filter((item) => item.kind === "vsl").length

  return (
    <div>
      {notices.map((notice) => (
        <div key={notice.source} className="empty-state board-notice">
          Couldn&apos;t load {notice.source}: {notice.error}
        </div>
      ))}

      <div className="board-tools">
        <input
          className="board-search"
          value={query}
          placeholder="Search by name"
          aria-label="Search by name"
          title="Search by name or id"
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className="filter-row" role="group" aria-label="Type">
          <FilterButton active={kind === "all"} onClick={() => setKind("all")} label="All" count={searched.length} title="Regular offers and VSL checkouts together" />
          <FilterButton active={kind === "offer"} onClick={() => setKind("offer")} label="Offers" count={offerCount} title="CampaignsMng offers, with their prelanders and affiliate links" />
          <FilterButton active={kind === "vsl"} onClick={() => setKind("vsl")} label="VSL checkout" count={vslCount} title="Our VSL, the partner VSL, and the checkout form. Not every prelander" />
        </div>
        <label className="board-sort">
          <span className="board-sort-label">Sort</span>
          <select
            className="tool-select"
            aria-label="Sort"
            title="Sort by name, type, prelander count, or link count"
            value={sortKey}
            onChange={(event) => chooseSort(event.target.value as SortKey)}
          >
            {SORTS.map((option) => (
              <option key={option.key} value={option.key}>
                {option.label}
              </option>
            ))}
          </select>
          <button type="button" className="dir-btn" title="Reverse the sort" onClick={() => setDirection((current) => (current === "asc" ? "desc" : "asc"))}>
            {direction === "asc" ? "Ascending" : "Descending"}
          </button>
        </label>
        <div className="view-switch" role="group" aria-label="View">
          <ViewButton active={view === "cards"} onClick={() => setView("cards")} label="Cards" title="Cards" />
          <ViewButton active={view === "list"} onClick={() => setView("list")} label="List" title="List" />
          <ViewButton active={view === "table"} onClick={() => setView("table")} label="Table" title="Table" />
        </div>
        <span className="count-badge">
          {visible.length === items.length ? `${items.length} total` : `${visible.length} of ${items.length}`}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="empty-state">No offers yet.</div>
      ) : visible.length === 0 ? (
        <div className="empty-state">No matches for “{query.trim() || "this filter"}”.</div>
      ) : view === "cards" ? (
        <div className="card-grid">
          {visible.map((item) => {
            const color = colorForKey(item.id)
            return (
              <a key={`${item.kind}:${item.id}`} className="item-card" href={item.href}>
                <div className="item-card-top">
                  <span className="item-avatar" style={{ background: color.bg, color: color.fg }}>
                    {item.name.charAt(0).toUpperCase()}
                  </span>
                  <span className="item-name">{item.name}</span>
                </div>
                <span className="item-meta">{item.id}</span>
                <div className="offer-counts">
                  <KindChip item={item} />
                  <span className="tag" title={item.kind === "vsl" ? "Our VSL for this checkout. Other prelanders are not counted" : "Prelanders on this offer"}>
                    {item.prelanders} prelanders
                  </span>
                  <span className="tag" title={item.kind === "vsl" ? "The partner VSL and the checkout form" : "Affiliate links"}>
                    {item.links} links
                  </span>
                </div>
              </a>
            )
          })}
        </div>
      ) : view === "list" ? (
        <div className="catalog-list">
          {visible.map((item) => (
            <a key={`${item.kind}:${item.id}`} className="catalog-row" href={item.href}>
              <span className="catalog-identity">
                <span className="catalog-name">{item.name}</span>
                <span className="catalog-id">{item.id}</span>
              </span>
              <KindChip item={item} />
              <span className="catalog-count num" title={item.kind === "vsl" ? "Our VSL for this checkout" : "Prelanders on this offer"}>
                {item.prelanders} prelanders
              </span>
              <span className="catalog-count num" title={item.kind === "vsl" ? "The partner VSL and the checkout form" : "Affiliate links"}>
                {item.links} links
              </span>
            </a>
          ))}
        </div>
      ) : (
        <div className="catalog-table-wrap">
          <table className="catalog-table">
            <thead>
              <tr>
                {SORTS.map((option) => (
                  <th key={option.key} className={option.key === "prelanders" || option.key === "links" ? "num" : undefined}>
                    <button
                      type="button"
                      className={sortKey === option.key ? "sort-btn is-active" : "sort-btn"}
                      onClick={() => chooseSort(option.key)}
                    >
                      {option.label}
                      {sortKey === option.key ? (direction === "asc" ? " ↑" : " ↓") : ""}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((item) => (
                <tr key={`${item.kind}:${item.id}`}>
                  <td>
                    <a className="catalog-name" href={item.href}>
                      {item.name}
                    </a>
                    <span className="catalog-id">{item.id}</span>
                  </td>
                  <td>
                    <KindChip item={item} />
                  </td>
                  <td className="num">{item.prelanders}</td>
                  <td className="num">{item.links}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function FilterButton({
  active,
  label,
  count,
  title,
  onClick,
}: {
  active: boolean
  label: string
  count: number
  title: string
  onClick: () => void
}) {
  return (
    <button type="button" className={active ? "filter-btn is-active" : "filter-btn"} title={title} onClick={onClick}>
      {label} <span className="num">{count}</span>
    </button>
  )
}

function ViewButton({ active, label, title, onClick }: { active: boolean; label: string; title: string; onClick: () => void }) {
  return (
    <button type="button" className={active ? "is-active" : undefined} aria-pressed={active} title={title} onClick={onClick}>
      {label}
    </button>
  )
}
