// 24x24, decorative only (aria-hidden)

import { CATEGORY_INFO } from "../lib/categories"
import type { Category } from "../lib/types"

const PATHS = {
  map: "M9 4l6 2 5-2v16l-5 2-6-2-5 2V6l5-2zm0 2.2v11.6l6 2V8.2l-6-2z",
  list: "M4 6h2v2H4V6zm4 0h12v2H8V6zm-4 5h2v2H4v-2zm4 0h12v2H8v-2zm-4 5h2v2H4v-2zm4 0h12v2H8v-2z",
  moon: "M14.5 3a8 8 0 1 0 6.5 12.6A7 7 0 0 1 14.5 3z",
  bookmark: "M6 3h12v18l-6-4-6 4V3z",
  bookmarkOutline: "M6 3h12v18l-6-4-6 4V3zm2 2v12.2l4-2.7 4 2.7V5H8z",
  info: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm-1 8v7h2v-7h-2zm0-3v2h2V7h-2z",
  close: "M6.4 5L12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6l5.6-5.6L5 6.4 6.4 5z",
  location: "M12 2a7 7 0 0 1 7 7c0 5-7 13-7 13S5 14 5 9a7 7 0 0 1 7-7zm0 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
  plus: "M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6V5z",
  check: "M9.5 16.2L5.3 12l-1.4 1.4 5.6 5.6L20.1 8.4 18.7 7 9.5 16.2z",
  clock: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 2a8 8 0 1 0 0 16 8 8 0 0 0 0-16zm1 3v4.6l3.5 2.1-1 1.7L11 12.7V7h2z",
  ticket: "M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4V7z",
  access: "M12 2a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM8 8h8v2h-3v4h3.5l2 5-1.8.8-1.5-3.8H11V10H8V8zm1 5.3v2.2A3.5 3.5 0 0 0 12.4 20a3.5 3.5 0 0 0 3.3-2.3l1.9.7A5.5 5.5 0 1 1 9 13.3z",
  quiet: "M4 9h4l5-4v14l-5-4H4V9zm12.6 1.4L18 9l2 2 2-2 1.4 1.4-2 2 2 2L22 15.8l-2-2-2 2-1.4-1.4 2-2-2-2z",
  external: "M14 3h7v7h-2V6.4l-8.3 8.3-1.4-1.4L17.6 5H14V3zM5 5h6v2H5v12h12v-6h2v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
  route: "M6 3a3 3 0 0 1 1 5.8V12a2 2 0 0 0 2 2h6a4 4 0 0 1 4 4v.2a3 3 0 1 1-2 0V18a2 2 0 0 0-2-2H9a4 4 0 0 1-4-4V8.8A3 3 0 0 1 6 3z",
  bell: "M12 2a6 6 0 0 1 6 6v4l2 3v1H4v-1l2-3V8a6 6 0 0 1 6-6zm-2 16h4a2 2 0 0 1-4 0z",
  fit: "M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 0h2v6h-6v-2h4v-4z",
  trash: "M9 3h6l1 2h4v2H4V5h4l1-2zM6 9h12l-1 12H7L6 9z",
  download: "M11 3h2v9.2l3.3-3.3 1.4 1.4L12 16l-5.7-5.7 1.4-1.4 3.3 3.3V3zM5 19h14v2H5v-2z",
  chevron: "M7.4 8.6L12 13.2l4.6-4.6L18 10l-6 6-6-6 1.4-1.4z",
  calendar: "M7 2h2v2h6V2h2v2h3v17H4V4h3V2zM6 9v10h12V9H6zm2 2h3v3H8v-3z",
} as const

export type IconName = keyof typeof PATHS

export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[name]} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}

export function CategoryIcon({ category, size = 20 }: { category: Category; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={CATEGORY_INFO[category].path} fill="currentColor" fillRule="evenodd" />
    </svg>
  )
}
