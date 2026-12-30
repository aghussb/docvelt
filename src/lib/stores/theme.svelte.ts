export type ThemeMode = 'light' | 'dark'

const THEME_KEY = 'docvelt_theme'
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

function isThemeMode(value: string | null | undefined): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

function readCookieTheme(): ThemeMode | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(/(?:^|;\s*)docvelt_theme=([^;]*)/)
  const value = match ? decodeURIComponent(match[1]) : null
  return isThemeMode(value) ? value : null
}

function readStorageTheme(): ThemeMode | null {
  if (typeof window === 'undefined') return null
  try {
    const value = window.localStorage.getItem(THEME_KEY)
    return isThemeMode(value) ? value : null
  } catch {
    return null
  }
}

function persistTheme(next: ThemeMode) {
  if (typeof document !== 'undefined') {
    document.cookie = `${THEME_KEY}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(THEME_KEY, next)
    } catch {
      // Ignore storage access errors (private mode / quota exceeded)
    }
  }
}

class ThemeStore {
  mode = $state<ThemeMode>('light')
  private initialized = false
  private storageBound = false

  init(initial: ThemeMode) {
    if (this.initialized) return
    this.initialized = true

    const cookieTheme = readCookieTheme()
    const storageTheme = readStorageTheme()
    const resolved = cookieTheme ?? storageTheme ?? initial

    this.mode = resolved
    this.apply()
    persistTheme(resolved)
    this.bindStorageSync()
  }

  toggle() {
    this.set(this.mode === 'dark' ? 'light' : 'dark')
  }

  set(next: ThemeMode) {
    this.initialized = true
    this.mode = next
    this.apply()
    persistTheme(next)
  }

  reset() {
    this.set('light')
  }

  private bindStorageSync() {
    if (this.storageBound || typeof window === 'undefined') return
    this.storageBound = true
    window.addEventListener('storage', (event) => {
      if (event.key !== THEME_KEY || !isThemeMode(event.newValue)) return
      if (event.newValue === this.mode) return
      this.mode = event.newValue
      this.apply()
      if (typeof document !== 'undefined') {
        document.cookie = `${THEME_KEY}=${event.newValue}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; SameSite=Lax`
      }
    })
  }

  private apply() {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    root.classList.toggle('dark', this.mode === 'dark')
    root.style.colorScheme = this.mode
  }
}

export const themeStore = new ThemeStore()
