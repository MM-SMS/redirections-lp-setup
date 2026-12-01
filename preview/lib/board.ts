export interface CatalogItem {
  id: string
  name: string
  href: string
  kind: "offer" | "vsl"
  kindLabel: string
  prelanders: number
  links: number
}

export interface PreviewLine {
  id: string
  name: string
  href: string
  kindLabel: string
  note?: string
  hint?: string
}
