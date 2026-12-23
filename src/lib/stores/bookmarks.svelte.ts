import { untrack } from 'svelte'

export interface SavedDocEntry {
  slug: string
  title: string
  updatedAt: number
}

const DB_NAME = 'docvelt_prefs'
const STORE_NAME = 'kv'
const FAVORITES_KEY = 'favorites'
const RECENTS_KEY = 'recents'
const MAX_RECENTS = 8

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, 1)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME)
        }
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function idbGet<T>(key: string): Promise<T | null> {
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly')
      const req = tx.objectStore(STORE_NAME).get(key)
      req.onsuccess = () => resolve((req.result as T | undefined) ?? null)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

async function idbSet<T>(key: string, value: T): Promise<void> {
  const db = await openDb()
  if (!db) return
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      tx.objectStore(STORE_NAME).put(value, key)
      tx.oncomplete = () => resolve()
      tx.onerror = () => resolve()
    } catch {
      resolve()
    }
  })
}

class BookmarksStore {
  favorites = $state<SavedDocEntry[]>([])
  recents = $state<SavedDocEntry[]>([])
  private initialized = false

  async init() {
    if (this.initialized || typeof window === 'undefined') return
    this.initialized = true
    const [favs, recs] = await Promise.all([
      idbGet<SavedDocEntry[]>(FAVORITES_KEY),
      idbGet<SavedDocEntry[]>(RECENTS_KEY)
    ])
    if (Array.isArray(favs)) this.favorites = favs
    if (Array.isArray(recs)) this.recents = recs
  }

  isFavorite(slug: string): boolean {
    return this.favorites.some((item) => item.slug === slug)
  }

  toggleFavorite(slug: string, title: string) {
    const exists = this.isFavorite(slug)
    const next = exists
      ? this.favorites.filter((item) => item.slug !== slug)
      : [{ slug, title, updatedAt: Date.now() }, ...this.favorites]
    this.favorites = next
    void idbSet(FAVORITES_KEY, $state.snapshot(next))
    return !exists
  }

  recordRecent(slug: string, title: string) {
    untrack(() => {
      if (this.recents[0]?.slug === slug && this.recents[0]?.title === title) return
      const next = [
        { slug, title, updatedAt: Date.now() },
        ...this.recents.filter((item) => item.slug !== slug)
      ].slice(0, MAX_RECENTS)
      this.recents = next
      void idbSet(RECENTS_KEY, $state.snapshot(next))
    })
  }

  reset() {
    this.favorites = []
    this.recents = []
    this.initialized = false
  }
}

export const bookmarksStore = new BookmarksStore()
