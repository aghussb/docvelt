export interface RecentDocEntry {
  slug: string
  title: string
  visitedAt: number
}

const STORAGE_KEY = 'docvelt_recent_docs'
const MAX_RECENT = 5

class RecentDocsStore {
  items = $state<RecentDocEntry[]>([])

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as RecentDocEntry[]
          if (Array.isArray(parsed)) {
            this.items = parsed.slice(0, MAX_RECENT)
          }
        }
      } catch {
        // Ignore corrupted localStorage
      }
    }
  }

  record(slug: string, title: string) {
    if (!slug || typeof window === 'undefined') return
    const next: RecentDocEntry[] = [
      { slug, title: title || slug, visitedAt: Date.now() },
      ...this.items.filter((i) => i.slug !== slug)
    ].slice(0, MAX_RECENT)
    this.items = next
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Ignore quota errors
    }
  }

  clear() {
    this.items = []
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore
    }
  }

  reset() {
    this.clear()
  }
}

export const recentDocsStore = new RecentDocsStore()
