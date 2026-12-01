"use client"

import { useMemo, useState } from "react"
import { colorForKey } from "../lib/avatarColor"
import type { PreviewLine } from "../lib/board"
import CopyButton from "./offers/[offer_id]/CopyButton"
import { PreviewFrame } from "./PreviewWindow"

type LineSort = "listed" | "name" | "kind"

export function RecordBoard({
  title,
  recordId,
  mark,
  stats,
  summary,
  lines,
  emptyNotes,
}: {
  title: string
  recordId: string
  mark?: string
  stats: string
  summary?: string
  lines: PreviewLine[]
  emptyNotes?: string[]
}) {
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState("all")
  const [sort, setSort] = useState<LineSort>("listed")
  const [selectedId, setSelectedId] = useState(lines[0]?.id ?? "")
  const color = colorForKey(recordId)

  const kinds = useMemo(() => {
    const seen: string[] = []
    for (const line of lines) {
      if (!seen.includes(line.kindLabel)) seen.push(line.kindLabel)
    }
    return seen
  }, [lines])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = lines.filter((line) => {
      if (kind !== "all" && line.kindLabel !== kind) return false
      if (!needle) return true
      return `${line.name} ${line.note ?? ""}`.toLowerCase().includes(needle)
    })
    if (sort === "listed") return filtered
    const sorted = [...filtered].sort((a, b) =>
      sort === "name" ? a.name.localeCompare(b.name) : a.kindLabel.localeCompare(b.kindLabel) || a.name.localeCompare(b.name),
    )
    return sorted
  }, [lines, query, kind, sort])

  const selected = visible.find((line) => line.id === selectedId) ?? visible[0] ?? null

  return (
    <>
      <a href="/" className="back-link">
        ← Back to offers
      </a>
      <div className="page-header">
        <div className="item-card-top record-title">
          <span className="item-avatar record-avatar" style={{ background: color.bg, color: color.fg }}>
            {title.charAt(0).toUpperCase()}
          </span>
          <div className="record-heading">
            <h1 className="page-title">{title}</h1>
            <code className="record-id">{recordId}</code>
            {summary && <p className="page-subtitle">{summary}</p>}
          </div>
        </div>
        <div className="record-badges">
          {mark && <span className="mark-badge">{mark}</span>}
          <span className="count-badge">{stats}</span>
        </div>
      </div>

      <div className="workspace">
        <aside className="workspace-side">
          <div className="board-tools side-tools">
            <input
              className="board-search"
              value={query}
              placeholder="Search by name"
              aria-label="Search by name"
              onChange={(event) => setQuery(event.target.value)}
            />
            <select className="tool-select" aria-label="Type" value={kind} onChange={(event) => setKind(event.target.value)}>
              <option value="all">All types</option>
              {kinds.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className="tool-select"
              aria-label="Sort"
              value={sort}
              onChange={(event) => setSort(event.target.value as LineSort)}
            >
              <option value="listed">As listed</option>
              <option value="name">Name</option>
              <option value="kind">Type</option>
            </select>
          </div>

          {emptyNotes?.map((note) => (
            <p key={note} className="side-note">
              {note}
            </p>
          ))}

          {visible.length === 0 ? (
            <div className="empty-state">No matches.</div>
          ) : (
            <ul className="line-list">
              {visible.map((line) => {
                const isSelected = selected?.id === line.id
                return (
                  <li key={line.id} className={isSelected ? "line is-selected" : "line"}>
                    <button type="button" className="line-main" onClick={() => setSelectedId(line.id)}>
                      <span className="tag">{line.kindLabel}</span>
                      <span className="line-name">{line.name}</span>
                      {line.note && <span className="tag">{line.note}</span>}
                      <span className="line-url" title={line.href}>
                        {line.href}
                      </span>
                    </button>
                    <div className="line-actions">
                      <a className="open-link" href={line.href} target="_blank" rel="noopener noreferrer">
                        Open ↗
                      </a>
                      <CopyButton value={line.href} />
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className="workspace-preview" aria-label="Preview">
          {selected ? (
            <>
              <div className="preview-window-bar">
                <span className="tag">{selected.kindLabel}</span>
                <span className="preview-window-title">{selected.name}</span>
                <span className="preview-window-url" title={selected.href}>
                  {selected.href}
                </span>
                <a className="open-link" href={selected.href} target="_blank" rel="noopener noreferrer">
                  Open ↗
                </a>
              </div>
              <PreviewFrame href={selected.href} title={selected.name} />
            </>
          ) : (
            <div className="preview-loading">Nothing to preview.</div>
          )}
        </section>
      </div>
    </>
  )
}
