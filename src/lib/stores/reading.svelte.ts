export type ReadingFontSize = 'sm' | 'md' | 'lg'
export type ReadingLineHeight = 'tight' | 'normal' | 'relaxed'
export type ReadingWidth = 'narrow' | 'normal' | 'wide'

interface ReadingPrefs {
  fontSize: ReadingFontSize
  lineHeight: ReadingLineHeight
  width: ReadingWidth
}

const STORAGE_KEY = 'docvelt_reading_prefs'
const DEFAULTS: ReadingPrefs = {
  fontSize: 'md',
  lineHeight: 'normal',
  width: 'normal'
}

class ReadingStore {
  fontSize = $state<ReadingFontSize>(DEFAULTS.fontSize)
  lineHeight = $state<ReadingLineHeight>(DEFAULTS.lineHeight)
  width = $state<ReadingWidth>(DEFAULTS.width)

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY)
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<ReadingPrefs>
          if (parsed.fontSize === 'sm' || parsed.fontSize === 'md' || parsed.fontSize === 'lg') {
            this.fontSize = parsed.fontSize
          }
          if (
            parsed.lineHeight === 'tight' ||
            parsed.lineHeight === 'normal' ||
            parsed.lineHeight === 'relaxed'
          ) {
            this.lineHeight = parsed.lineHeight
          }
          if (parsed.width === 'narrow' || parsed.width === 'normal' || parsed.width === 'wide') {
            this.width = parsed.width
          }
        }
      } catch {
        // Ignore corrupted localStorage values
      }
    }
  }

  private persist() {
    if (typeof window === 'undefined') return
    try {
      const payload: ReadingPrefs = {
        fontSize: this.fontSize,
        lineHeight: this.lineHeight,
        width: this.width
      }
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }

  setFontSize(size: ReadingFontSize) {
    this.fontSize = size
    this.persist()
  }

  setLineHeight(lh: ReadingLineHeight) {
    this.lineHeight = lh
    this.persist()
  }

  setWidth(w: ReadingWidth) {
    this.width = w
    this.persist()
  }

  reset() {
    this.fontSize = DEFAULTS.fontSize
    this.lineHeight = DEFAULTS.lineHeight
    this.width = DEFAULTS.width
    this.persist()
  }

  get isDefault(): boolean {
    return (
      this.fontSize === DEFAULTS.fontSize &&
      this.lineHeight === DEFAULTS.lineHeight &&
      this.width === DEFAULTS.width
    )
  }

  get fontSizeCss(): string {
    if (this.fontSize === 'sm') return '0.89rem'
    if (this.fontSize === 'lg') return '1.08rem'
    return '0.96rem'
  }

  get lineHeightCss(): string {
    if (this.lineHeight === 'tight') return '1.52'
    if (this.lineHeight === 'relaxed') return '1.9'
    return '1.72'
  }

  get maxWidthClass(): string {
    if (this.width === 'narrow') return 'max-w-[65ch]'
    if (this.width === 'wide') return 'max-w-[110ch]'
    return ''
  }
}

export const readingStore = new ReadingStore()
