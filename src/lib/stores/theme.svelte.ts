export type ThemeMode = 'light' | 'dark'

class ThemeStore {
  mode = $state<ThemeMode>('light')
  private initialized = false

  init(initial: ThemeMode) {
    if (this.initialized) return
    this.initialized = true
    this.mode = initial
    this.apply()
  }

  toggle() {
    this.set(this.mode === 'dark' ? 'light' : 'dark')
  }

  set(next: ThemeMode) {
    this.initialized = true
    this.mode = next
    this.apply()
    if (typeof document !== 'undefined') {
      document.cookie = `docvelt_theme=${next}; path=/; max-age=31536000; SameSite=Lax`
    }
  }

  reset() {
    this.set('light')
  }

  private apply() {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.toggle('dark', this.mode === 'dark')
    root.style.colorScheme = this.mode
  }
}

export const themeStore = new ThemeStore()
