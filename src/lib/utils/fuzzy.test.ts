import { describe, expect, it } from 'vitest'
import { fuzzyFilter, fuzzyScore } from './fuzzy'

describe('fuzzyScore', () => {
  it('returns positive score for empty query', () => {
    expect(fuzzyScore('Graph Demo', '')).toBeGreaterThan(0)
  })

  it('ranks exact match higher than prefix and substring', () => {
    const exact = fuzzyScore('docvelt', 'docvelt')
    const prefix = fuzzyScore('docvelt guide', 'docvelt')
    const substring = fuzzyScore('pengantar docvelt', 'docvelt')

    expect(exact).toBeGreaterThan(prefix)
    expect(prefix).toBeGreaterThan(substring)
  })

  it('supports subsequence matching and returns 0 when unmatched', () => {
    expect(fuzzyScore('docvelt', 'dvlt')).toBeGreaterThan(0)
    expect(fuzzyScore('docvelt', 'zzz')).toBe(0)
  })
})

describe('fuzzyFilter', () => {
  const collections = [
    { id: 'docvelt', name: 'Pengantar docvelt' },
    { id: 'graph-demo', name: 'Graph Demo' },
    { id: 'nesting-hell', name: 'Nesting Hell Test' },
    { id: 'boilerplate-rule', name: 'boilerplate-rule' }
  ]

  it('returns original list when query is blank', () => {
    expect(fuzzyFilter(collections, '   ', (c) => c.name)).toHaveLength(4)
  })

  it('filters collections with multi-token and subsequence queries', () => {
    const res = fuzzyFilter(collections, 'grph dmo', (c) => `${c.name} ${c.id}`)
    expect(res.map((c) => c.id)).toEqual(['graph-demo'])
  })
})
