const DEFAULT_CATALOG_URL = "https://reverse.orione.io/api/vsl-catalog"

export const VSL_CHECKOUT_MARK = "vsl_checkout_partner"

export interface VslPrelander {
  id: string
  name: string
  url: string
}

export interface VslCheckout {
  id: string
  sourceVslUrl: string
  finalUrl: string
  showAfterSeconds: number
  label: string
  prelanderId?: string
}

export interface VslCatalog {
  prelanders: VslPrelander[]
  checkouts: VslCheckout[]
}

export type VslCatalogResult =
  | { ok: true; catalog: VslCatalog }
  | { ok: false; error: string }

function catalogUrl(): string {
  const configured = process.env.VSL_CATALOG_URL?.trim()
  return configured || DEFAULT_CATALOG_URL
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === "http:" || url.protocol === "https:"
  } catch {
    return false
  }
}

function asPrelander(value: unknown): VslPrelander | null {
  if (!value || typeof value !== "object") return null
  const item = value as { id?: unknown; name?: unknown; url?: unknown }
  if (typeof item.id !== "string" || !item.id.trim()) return null
  if (typeof item.name !== "string" || !item.name.trim()) return null
  if (typeof item.url !== "string" || !item.url.startsWith("/lp/")) return null
  return { id: item.id.trim(), name: item.name.trim(), url: item.url }
}

function asCheckout(value: unknown): VslCheckout | null {
  if (!value || typeof value !== "object") return null
  const item = value as {
    id?: unknown
    sourceVslUrl?: unknown
    finalUrl?: unknown
    showAfterSeconds?: unknown
    label?: unknown
    prelanderId?: unknown
  }
  if (typeof item.id !== "string" || !item.id.trim()) return null
  if (typeof item.sourceVslUrl !== "string" || !isHttpUrl(item.sourceVslUrl)) return null
  if (typeof item.finalUrl !== "string" || !isHttpUrl(item.finalUrl)) return null
  if (typeof item.showAfterSeconds !== "number" || !Number.isFinite(item.showAfterSeconds)) return null
  if (item.showAfterSeconds < 0) return null
  if (typeof item.label !== "string" || !item.label.trim()) return null
  const prelanderId = typeof item.prelanderId === "string" ? item.prelanderId.trim() : ""
  return {
    id: item.id.trim(),
    sourceVslUrl: item.sourceVslUrl,
    finalUrl: item.finalUrl,
    showAfterSeconds: item.showAfterSeconds,
    label: item.label.trim(),
    ...(prelanderId ? { prelanderId } : {}),
  }
}

export function formatShowAfter(seconds: number): string {
  const whole = Math.round(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return `${minutes}:${String(rest).padStart(2, "0")}`
}

export async function fetchVslCatalog(): Promise<VslCatalogResult> {
  const token = process.env.AUTH_TOKEN
  if (!token) return { ok: false, error: "AUTH_TOKEN is not set in the environment." }

  const url = catalogUrl()
  try {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
    const text = await res.text()
    let data: unknown
    try {
      data = JSON.parse(text)
    } catch {
      return {
        ok: false,
        error: `Non-JSON response from ${url} (status ${res.status}): ${text.slice(0, 200)}`,
      }
    }

    if (!res.ok) {
      const parsed = data as { error?: string; message?: string }
      return {
        ok: false,
        error: parsed.error || parsed.message || `Request to ${url} failed with status ${res.status}`,
      }
    }

    const body = data as { prelanders?: unknown; checkouts?: unknown }
    const prelanders = Array.isArray(body.prelanders)
      ? body.prelanders.flatMap((item) => {
          const parsed = asPrelander(item)
          return parsed ? [parsed] : []
        })
      : []
    const checkouts = Array.isArray(body.checkouts)
      ? body.checkouts.flatMap((item) => {
          const parsed = asCheckout(item)
          return parsed ? [parsed] : []
        })
      : []

    prelanders.sort((a, b) => a.name.localeCompare(b.name))
    checkouts.sort((a, b) => a.label.localeCompare(b.label))
    return { ok: true, catalog: { prelanders, checkouts } }
  } catch (err) {
    return {
      ok: false,
      error: `Fetch to ${url} failed: ${err instanceof Error ? err.message : "Unknown error"}`,
    }
  }
}
