export interface CustomSnippet {
  id: string
  label: string
  hint: string
  content: string
}

const STORAGE_KEY = 'docvelt_custom_snippets'

class SnippetsStore {
  items = $state<CustomSnippet[]>([])
  private initialized = false

  init() {
    if (this.initialized || typeof window === 'undefined') return
    this.initialized = true
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        this.items = parsed.filter(
          (x): x is CustomSnippet =>
            x &&
            typeof x.id === 'string' &&
            typeof x.label === 'string' &&
            typeof x.content === 'string'
        )
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  add(input: { label: string; hint?: string; content: string }): CustomSnippet {
    const label = input.label.trim()
    const content = input.content
    const item: CustomSnippet = {
      id: `snip-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      label,
      hint: input.hint?.trim() || 'Snippet',
      content
    }
    this.items = [item, ...this.items]
    this.persist()
    return item
  }

  remove(id: string) {
    this.items = this.items.filter((s) => s.id !== id)
    this.persist()
  }

  reset() {
    this.items = []
    this.initialized = false
    if (typeof window === 'undefined') return
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
  }

  private persist() {
    if (typeof window === 'undefined') return
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items))
    } catch {
      // Ignore storage quota errors
    }
  }
}

export const snippetsStore = new SnippetsStore()
