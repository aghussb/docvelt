import { flattenDocTree, getCollections, getDocBySlug, getDocTree } from '$lib/server/docs'
import type { PageServerLoad } from './$types'

interface TodoItemEntry {
  text: string
  checked: boolean
}

interface TodoBlockEntry {
  title: string
  items: TodoItemEntry[]
  done: number
  total: number
}

interface DocTodoSummary {
  slug: string
  title: string
  collectionId: string
  collectionName: string
  blocks: TodoBlockEntry[]
  done: number
  total: number
}

function parseTodoBlocks(markdown: string): TodoBlockEntry[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const blocks: TodoBlockEntry[] = []
  let i = 0

  while (i < lines.length) {
    const startMatch = /^::todo(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (!startMatch) {
      i++
      continue
    }
    const title = /title="([^"]*)"/.exec(startMatch[1] ?? '')?.[1]?.trim() || 'Daftar Tugas'
    const items: TodoItemEntry[] = []
    i++
    while (i < lines.length && !/^::\s*$/.test(lines[i])) {
      const m = /^\s*[-*]\s+\[([ xX])\]\s+(.+)$/.exec(lines[i])
      if (m) {
        items.push({ checked: m[1].toLowerCase() === 'x', text: m[2].trim() })
      }
      i++
    }
    if (i < lines.length) i++
    if (items.length > 0) {
      const done = items.filter((it) => it.checked).length
      blocks.push({ title, items, done, total: items.length })
    }
  }
  return blocks
}

export const load: PageServerLoad = async () => {
  const collections = await getCollections()
  const collectionMap = new Map(collections.map((c) => [c.id, c.title]))
  const tree = await getDocTree()
  const files = flattenDocTree(tree).filter((n) => !n.isDirectory)

  const docs: DocTodoSummary[] = []
  let totalTasks = 0
  let totalDone = 0

  for (const node of files) {
    const doc = await getDocBySlug(node.slug)
    if (!doc) continue
    const blocks = parseTodoBlocks(doc.body)
    if (blocks.length === 0) continue

    const done = blocks.reduce((acc, b) => acc + b.done, 0)
    const total = blocks.reduce((acc, b) => acc + b.total, 0)
    totalTasks += total
    totalDone += done

    const collectionId = node.slug.split('/')[0] ?? ''
    docs.push({
      slug: node.slug,
      title: doc.meta.title,
      collectionId,
      collectionName: collectionMap.get(collectionId) ?? collectionId,
      blocks,
      done,
      total
    })
  }

  return {
    docs,
    collections: collections.filter((c) => docs.some((d) => d.collectionId === c.id)),
    stats: {
      totalDocs: docs.length,
      totalTasks,
      totalDone,
      totalOpen: totalTasks - totalDone,
      percent: totalTasks > 0 ? Math.round((totalDone / totalTasks) * 100) : 0
    }
  }
}
