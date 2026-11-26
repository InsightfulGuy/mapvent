import type { Category } from "./types"

export const CATEGORY_INFO: Record<Category, { label: string; path: string }> = {
  music: {
    label: "Music",
    // eighth note
    path: "M9 18.5a2.5 2.5 0 1 1-2.5-2.5c.53 0 1.02.16 1.5.43V5l10-2v11.5a2.5 2.5 0 1 1-2.5-2.5c.53 0 1.02.16 1.5.43V6.2l-8 1.6v10.7z",
  },
  art: {
    label: "Art",
    // picture frame
    path: "M4 4h16v16H4V4zm2 2v9.6l3.5-3.5 3 3 2.5-2.5L18 15.6V6H6zm9 3.25a1.75 1.75 0 1 0 0-.01z",
  },
  party: {
    label: "Party",
    // sparkle
    path: "M12 2l2.2 6.6L21 11l-6.8 2.4L12 20l-2.2-6.6L3 11l6.8-2.4L12 2z",
  },
  talk: {
    label: "Talk",
    // speech bubble
    path: "M4 5h16v11H9l-5 4V5z",
  },
  sport: {
    label: "Sport",
    // dumbbell (ball looked like a no entry sign)
    path: "M1.5 10h2V7.5h3v9h-3V14h-2v-4zm21 0h-2V7.5h-3v9h3V14h2v-4zM7.5 11h9v2h-9v-2z",
  },
  other: {
    label: "Other",
    // three dots
    path: "M6 10.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm6 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z",
  },
}

export function formatPrice(price: number): string {
  return price === 0 ? "Free" : `CHF ${price % 1 === 0 ? price : price.toFixed(2)}`
}
