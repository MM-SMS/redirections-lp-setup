"use client"

import { useEffect, useState } from "react"

interface FrameTarget {
  src: string
  sandbox?: string
}

function frameTarget(href: string): FrameTarget {
  const url = new URL(href, window.location.origin)
  if (url.origin === window.location.origin) {
    return { src: `${url.pathname}${url.search}${url.hash}` }
  }
  return {
    src: `/api/preview-frame?url=${encodeURIComponent(url.href)}`,
    sandbox: "allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads",
  }
}

export function PreviewFrame({ href, title }: { href: string; title: string }) {
  const [target, setTarget] = useState<FrameTarget | null>(null)

  useEffect(() => {
    setTarget(frameTarget(href))
  }, [href])

  if (!target) return <div className="preview-loading">Loading preview…</div>

  return (
    <iframe
      key={target.src}
      className="preview-frame"
      title={title}
      src={target.src}
      sandbox={target.sandbox}
    />
  )
}

export function PreviewButton({ href, title }: { href: string; title: string }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false)
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = "hidden"
    document.addEventListener("keydown", onKey)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  return (
    <>
      <button type="button" className="preview-btn" onClick={() => setOpen(true)}>
        Preview
      </button>
      {open && (
        <div className="preview-backdrop" onClick={() => setOpen(false)}>
          <div
            className="preview-window"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            onClick={(event) => event.stopPropagation()}
          >
            <div className="preview-window-bar">
              <span className="preview-window-title">{title}</span>
              <span className="preview-window-url" title={href}>
                {href}
              </span>
              <button type="button" className="preview-close" onClick={() => setOpen(false)}>
                Close
              </button>
            </div>
            <PreviewFrame href={href} title={title} />
          </div>
        </div>
      )}
    </>
  )
}

export interface PreviewLand {
  id: string
  name: string
  href: string
}

export function PreviewStage({
  checkoutHref,
  checkoutLabel,
  partnerHref,
  lands,
}: {
  checkoutHref: string
  checkoutLabel: string
  partnerHref: string
  lands: PreviewLand[]
}) {
  const [mode, setMode] = useState<"checkout" | "partner" | "land">("checkout")
  const [landId, setLandId] = useState(lands[0]?.id ?? "")
  const land = lands.find((item) => item.id === landId) ?? lands[0]
  const href = mode === "checkout" ? checkoutHref : mode === "partner" ? partnerHref : land?.href ?? checkoutHref
  const title = mode === "checkout" ? checkoutLabel : mode === "partner" ? "Partner VSL" : land?.name ?? "Our VSL"

  return (
    <div className="preview-stage">
      <div className="preview-window-bar">
        <button
          type="button"
          className={mode === "checkout" ? "preview-tab is-active" : "preview-tab"}
          onClick={() => setMode("checkout")}
        >
          Checkout
        </button>
        <button
          type="button"
          className={mode === "partner" ? "preview-tab is-active" : "preview-tab"}
          onClick={() => setMode("partner")}
        >
          Partner VSL
        </button>
        {lands.length > 0 && (
          <button
            type="button"
            className={mode === "land" ? "preview-tab is-active" : "preview-tab"}
            onClick={() => setMode("land")}
          >
            Our VSL
          </button>
        )}
        {mode === "land" && lands.length > 1 && (
          <select
            className="preview-select"
            value={land?.id ?? ""}
            aria-label="Our VSL"
            onChange={(event) => setLandId(event.target.value)}
          >
            {lands.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        )}
        <span className="preview-window-url" title={href}>
          {href}
        </span>
      </div>
      <PreviewFrame href={href} title={title} />
    </div>
  )
}
