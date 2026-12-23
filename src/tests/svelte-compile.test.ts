import fs from 'node:fs'
import path from 'node:path'
import { compile } from 'svelte/compiler'
import { describe, expect, it } from 'vitest'

function collectSvelteFiles(dir: string): string[] {
  const results: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      results.push(...collectSvelteFiles(full))
    } else if (entry.isFile() && entry.name.endsWith('.svelte')) {
      results.push(full)
    }
  }
  return results
}

const srcRoot = path.resolve(process.cwd(), 'src')
const svelteFiles = collectSvelteFiles(srcRoot)

describe('svelte/compiler sanity check', () => {
  it('finds svelte components in src/', () => {
    expect(svelteFiles.length).toBeGreaterThan(0)
  })

  it('compiles all .svelte files without syntax or invalid closing tag errors', () => {
    const errors: string[] = []

    for (const file of svelteFiles) {
      const source = fs.readFileSync(file, 'utf8')
      const rel = path.relative(process.cwd(), file)
      try {
        compile(source, { filename: file, runes: true, generate: 'client' })
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err)
        errors.push(`${rel}: ${message}`)
      }
    }

    expect(errors).toEqual([])
  })
})
