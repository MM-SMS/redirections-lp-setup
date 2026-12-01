import { NextRequest, NextResponse } from "next/server"

export const dynamic = "force-dynamic"

const MAX_BYTES = 2_000_000
const MAX_REDIRECTS = 5

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/\.$/, "")
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".local") ||
    host.endsWith(".internal")
  ) {
    return true
  }

  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const parts = ipv4.slice(1).map(Number)
    if (parts.some((part) => part > 255)) return true
    const [a, b] = parts
    if (a === 0 || a === 10 || a === 127) return true
    if (a === 169 && b === 254) return true
    if (a === 172 && b >= 16 && b <= 31) return true
    if (a === 192 && b === 168) return true
    if (a === 100 && b >= 64 && b <= 127) return true
    return false
  }

  return host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")
}

function publicUrl(value: string): URL | null {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return null
  }
  if (url.username || url.password) return null
  if (url.protocol !== "http:" && url.protocol !== "https:") return null
  if (isPrivateHost(url.hostname)) return null
  if (url.pathname.startsWith("/api/preview-frame")) return null
  return url
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }
    return entities[char]
  })
}

function messagePage(text: string): NextResponse {
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{margin:0;font:14px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#f5f6fb;color:#374151}
    main{padding:28px}
  </style></head><body><main>${escapeHtml(text)}</main></body></html>`
  return new NextResponse(html, {
    status: 200,
    headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
  })
}

function readablePreview(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<script\b[^>]*\/?>/gi, "")
    .replace(/<meta\b[^>]*http-equiv=["']refresh["'][^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "")
}

function withBase(html: string, baseHref: string): string {
  const tag = `<base href="${escapeHtml(baseHref)}">`
  const withoutBase = readablePreview(html).replace(/<base\b[^>]*>/gi, "")
  const withoutFrameMeta = withoutBase.replace(
    /<meta\b[^>]*http-equiv=["'](?:content-security-policy|x-frame-options)["'][^>]*>/gi,
    ""
  )
  if (/<head\b[^>]*>/i.test(withoutFrameMeta)) {
    return withoutFrameMeta.replace(/<head\b[^>]*>/i, (head) => `${head}${tag}`)
  }
  return `<!doctype html><html><head>${tag}</head><body>${withoutFrameMeta}</body></html>`
}

async function fetchPublic(start: URL): Promise<{ response: Response; finalUrl: URL }> {
  let current = start
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(current, {
      redirect: "manual",
      headers: {
        accept: "text/html,application/xhtml+xml",
        "user-agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      },
      signal: AbortSignal.timeout(12000),
    })
    if (response.status < 300 || response.status >= 400) return { response, finalUrl: current }
    const location = response.headers.get("location")
    if (!location || hop === MAX_REDIRECTS) return { response, finalUrl: current }
    const next = publicUrl(new URL(location, current).href)
    if (!next) throw new Error("Redirect left the public web")
    current = next
  }
  throw new Error("Too many redirects")
}

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("url")?.trim() || ""
  const target = publicUrl(raw)
  if (!target) return messagePage("This address cannot be shown in the preview.")

  try {
    const { response, finalUrl } = await fetchPublic(target)
    if (!response.ok) return messagePage(`The page answered ${response.status}. Open it in a new tab to see it.`)

    const type = response.headers.get("content-type") || ""
    if (!type.includes("text/html") && !type.includes("application/xhtml")) {
      return messagePage("This link is not an HTML page. Open it in a new tab to see it.")
    }

    const length = Number(response.headers.get("content-length") || 0)
    if (length > MAX_BYTES) return messagePage("The page is too large to preview here.")

    const bytes = await response.arrayBuffer()
    if (bytes.byteLength > MAX_BYTES) return messagePage("The page is too large to preview here.")

    const html = withBase(new TextDecoder().decode(bytes), new URL("./", finalUrl).href)
    return new NextResponse(html, {
      status: 200,
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "no-store",
        "x-content-type-options": "nosniff",
      },
    })
  } catch {
    return messagePage("The page could not be loaded into the preview.")
  }
}
