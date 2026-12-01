"use client"

export function Hint({ label, text, align = "start" }: { label: string; text: string; align?: "start" | "end" }) {
  return (
    <span className={align === "end" ? "hint hint-end" : "hint"}>
      <button type="button" className="hint-btn" aria-label={label}>
        i
      </button>
      <span className="hint-bubble" role="tooltip">
        {text}
      </span>
    </span>
  )
}
