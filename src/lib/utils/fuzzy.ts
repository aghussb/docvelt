/**
 * Lightweight, zero-dependency fuzzy matcher inspired by Sublime/VS Code scoring.
 * Supports exact, prefix, substring, multi-token, and subsequence matches.
 * Returns a positive score if matched, or 0 if not matched.
 */
export function fuzzyScore(text: string, rawQuery: string): number {
  const query = rawQuery.trim().toLowerCase()
  if (!query) return 1

  const target = text.toLowerCase()
  if (target === query) return 1000
  if (target.startsWith(query)) return 800 + Math.max(0, 100 - target.length)
  if (target.includes(query)) return 600 + Math.max(0, 100 - target.indexOf(query))

  // Multi-token match (any order)
  const tokens = query.split(/\s+/).filter(Boolean)
  if (tokens.length > 1) {
    let total = 0
    for (const token of tokens) {
      const score = fuzzySingleScore(target, token)
      if (score === 0) return 0
      total += score
    }
    return Math.round(total / tokens.length)
  }

  return fuzzySingleScore(target, query)
}

function fuzzySingleScore(target: string, query: string): number {
  if (target.includes(query)) {
    return 500 + Math.max(0, 50 - target.indexOf(query))
  }

  // Subsequence matching (e.g. "dvlt" -> "docvelt", "pgntr" -> "pengantar")
  let qi = 0
  let score = 0
  let consecutive = 0
  let prevMatchIndex = -2

  for (let ti = 0; ti < target.length && qi < query.length; ti++) {
    if (target[ti] === query[qi]) {
      const isWordStart = ti === 0 || /[\s/_-]/.test(target[ti - 1])
      if (ti === prevMatchIndex + 1) {
        consecutive++
        score += 18 + consecutive * 6
      } else {
        consecutive = 0
        score += isWordStart ? 16 : 6
      }
      prevMatchIndex = ti
      qi++
    }
  }

  if (qi < query.length) return 0
  return Math.max(1, score - Math.max(0, target.length - query.length) * 0.25)
}

export function fuzzyFilter<T>(items: T[], query: string, getText: (item: T) => string): T[] {
  const q = query.trim()
  if (!q) return items

  return items
    .map((item) => ({ item, score: fuzzyScore(getText(item), q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
}
