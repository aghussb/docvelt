import type { HttpMethod } from '$lib/components/modals/api-endpoint-modal/index.svelte'
import type { FieldDraftItem } from '$lib/components/modals/field-group-modal/index.svelte'
import type { FileTreeDraftNode } from '$lib/components/modals/file-tree-modal/TreeEditorNode.svelte'
import { looksLikeFileTree } from '$lib/utils/file-tree'

export function findCodeGroupBlockAt(
  text: string,
  pos: number
): {
  from: number
  to: number
  tabs: Array<{ label: string; lang: string; code: string }>
} | null {
  const regex = /^::code-group[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const inner = m[1] ?? ''
    const tabs: Array<{ label: string; lang: string; code: string }> = []
    const fenceRegex = /```([^\n]*)\n([\s\S]*?)```/g
    for (const fm of inner.matchAll(fenceRegex)) {
      const meta = (fm[1] ?? '').trim()
      const labelMatch = meta.match(/\[([^\]]+)\]/)
      const lang =
        meta
          .replace(/\[[^\]]+\]/g, '')
          .trim()
          .split(/\s+/)[0] || 'text'
      const label = labelMatch ? labelMatch[1].trim() : lang
      tabs.push({ label, lang, code: (fm[2] ?? '').replace(/\n$/, '') })
    }
    if (tabs.length === 0) return null
    return { from, to, tabs }
  }
  return null
}

export function findDiffBlockAt(
  text: string,
  pos: number
): { from: number; to: number; title: string; before: string; after: string } | null {
  const regex = /^::diff(?:\{([^}]*)\})?[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const title = /title="([^"]*)"/.exec(m[1] ?? '')?.[1]?.trim() || 'Diff'
    const lines = (m[2] ?? '').replace(/\n$/, '').split('\n')
    const beforeLines: string[] = []
    const afterLines: string[] = []
    for (const raw of lines) {
      if (raw.startsWith('- ')) beforeLines.push(raw.slice(2))
      else if (raw.startsWith('-')) beforeLines.push(raw.slice(1))
      else if (raw.startsWith('+ ')) afterLines.push(raw.slice(2))
      else if (raw.startsWith('+')) afterLines.push(raw.slice(1))
      else {
        const ctx = raw.startsWith('  ') ? raw.slice(2) : raw
        beforeLines.push(ctx)
        afterLines.push(ctx)
      }
    }
    return {
      from,
      to,
      title,
      before: beforeLines.join('\n'),
      after: afterLines.join('\n')
    }
  }
  return null
}

export function parseAsciiTreeToNodes(rawSource: string): FileTreeDraftNode[] {
  const lines = rawSource.replace(/\r\n/g, '\n').split('\n')
  const root: FileTreeDraftNode[] = []
  const stack: Array<{ depth: number; children: FileTreeDraftNode[] }> = [
    { depth: -1, children: root }
  ]
  let seq = 0

  for (const raw of lines) {
    if (!raw.trim()) continue
    const match = /^([│├└─\s]*)(.+?)\s*$/.exec(raw)
    if (!match) continue
    const prefix = match[1] ?? ''
    const cleanName = (match[2] ?? '').trim()
    if (!cleanName) continue
    const isFolder = cleanName.endsWith('/')
    const name = isFolder ? cleanName.slice(0, -1) : cleanName
    const depth =
      prefix.length === 0
        ? 0
        : Math.max(
            1,
            Math.round(prefix.replace(/[├└]──\s?|│\s{3}|\s{4}/g, '\t').split('\t').length - 1)
          )

    const node: FileTreeDraftNode = {
      id: `ft-${Date.now()}-${seq++}`,
      name,
      isFolder,
      open: true,
      children: []
    }
    while (stack.length > 1 && stack[stack.length - 1].depth >= depth) {
      stack.pop()
    }
    const parent = stack[stack.length - 1]
    parent.children.push(node)
    if (isFolder) {
      stack.push({ depth, children: node.children })
    }
  }
  return root
}

export function findFileTreeBlockAt(
  text: string,
  pos: number
): { from: number; to: number; title: string; nodes: FileTreeDraftNode[] } | null {
  const regex = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const meta = (m[1] ?? '').trim()
    const labelMatch = meta.match(/\[([^\]]+)\]/)
    const lang =
      meta
        .replace(/\[[^\]]+\]/g, '')
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase() || ''
    const body = (m[2] ?? '').replace(/\n$/, '')
    if (lang === 'tree' || lang === 'filetree' || looksLikeFileTree(body, lang)) {
      const nodes = parseAsciiTreeToNodes(body)
      if (nodes.length === 0) return null
      return {
        from,
        to,
        title: labelMatch ? labelMatch[1].trim() : 'File Tree',
        nodes
      }
    }
  }
  return null
}

export function findApiBlockAt(
  text: string,
  pos: number
): { from: number; to: number; method: HttpMethod; path: string; body: string } | null {
  const regex = /^::api(?:\{([^}]*)\})?[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const attrs = m[1] ?? ''
    const rawMethod = (/method="([^"]*)"/.exec(attrs)?.[1] ?? 'GET').toUpperCase()
    const method: HttpMethod =
      rawMethod === 'POST' || rawMethod === 'PUT' || rawMethod === 'PATCH' || rawMethod === 'DELETE'
        ? rawMethod
        : 'GET'
    const path = /path="([^"]*)"/.exec(attrs)?.[1]?.trim() || '/api/v1/items'
    return { from, to, method, path, body: (m[2] ?? '').trim() }
  }
  return null
}

export function findFieldGroupBlockAt(
  text: string,
  pos: number
): { from: number; to: number; fields: Array<Omit<FieldDraftItem, 'id'>> } | null {
  const regex = /^::field-group[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const inner = m[1] ?? ''
    const fields: Array<Omit<FieldDraftItem, 'id'>> = []
    const fieldRegex = /^::field(?:\{([^}]*)\})?[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
    for (const fm of inner.matchAll(fieldRegex)) {
      const attrs = fm[1] ?? ''
      fields.push({
        name: /name="([^"]*)"/.exec(attrs)?.[1]?.trim() || 'field',
        type: /type="([^"]*)"/.exec(attrs)?.[1]?.trim() || 'string',
        required: /\brequired(?:="true")?\b/.test(attrs),
        defaultVal: /default="([^"]*)"/.exec(attrs)?.[1]?.trim() || '',
        description: (fm[2] ?? '').trim()
      })
    }
    if (fields.length === 0) return null
    return { from, to, fields }
  }
  return null
}

export function findTabsBlockAt(
  text: string,
  pos: number
): {
  from: number
  to: number
  tabs: Array<{ label: string; icon?: string; content: string }>
} | null {
  const regex = /^::tabs[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const inner = m[1] ?? ''
    const tabs: Array<{ label: string; icon?: string; content: string }> = []
    const tabRegex = /^::tab(?:\{([^}]*)\})?[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
    for (const tm of inner.matchAll(tabRegex)) {
      const attrs = tm[1] ?? ''
      const label = /label="([^"]*)"/.exec(attrs)?.[1]?.trim() || `Tab ${tabs.length + 1}`
      const icon = /icon="([^"]*)"/.exec(attrs)?.[1]?.trim() || ''
      tabs.push({ label, icon, content: (tm[2] ?? '').trim() })
    }
    if (tabs.length === 0) return null
    return { from, to, tabs }
  }
  return null
}

export function findTodoBlockAt(
  text: string,
  pos: number
): {
  from: number
  to: number
  title: string
  items: Array<{ text: string; checked: boolean }>
} | null {
  const regex = /^::todo(?:\{([^}]*)\})?[ \t]*\n([\s\S]*?)^::[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const title = /title="([^"]*)"/.exec(m[1] ?? '')?.[1]?.trim() || 'Daftar Tugas'
    const items: Array<{ text: string; checked: boolean }> = []
    for (const raw of (m[2] ?? '').split('\n')) {
      const tm = /^\s*[-*]\s+\[([ xX])\]\s+(.+)$/.exec(raw)
      if (tm) items.push({ checked: tm[1].toLowerCase() === 'x', text: tm[2].trim() })
    }
    if (items.length === 0) return null
    return { from, to, title, items }
  }
  return null
}

export function findFencedCodeBlockAt(
  text: string,
  pos: number
): { from: number; to: number; lang: string; filename: string; code: string } | null {
  const regex = /^```([^\n]*)\n([\s\S]*?)^```[ \t]*$/gm
  for (const m of text.matchAll(regex)) {
    const from = m.index ?? -1
    if (from < 0) continue
    const to = from + m[0].length
    if (pos < from || pos > to) continue
    const meta = (m[1] ?? '').trim()
    const labelMatch = meta.match(/\[([^\]]+)\]/)
    const lang =
      meta
        .replace(/\[[^\]]+\]/g, '')
        .trim()
        .split(/\s+/)[0]
        ?.toLowerCase() || 'text'
    const body = (m[2] ?? '').replace(/\n$/, '')
    if (
      lang === 'mermaid' ||
      lang === 'dbml' ||
      lang === 'excalidraw' ||
      lang === 'tree' ||
      lang === 'filetree' ||
      looksLikeFileTree(body, lang)
    ) {
      return null
    }
    const before = text.slice(0, from)
    const lastCgOpen = before.lastIndexOf('::code-group')
    if (lastCgOpen !== -1) {
      const afterOpen = before.slice(lastCgOpen)
      if (!/^::\s*$/m.test(afterOpen)) return null
    }
    return {
      from,
      to,
      lang,
      filename: labelMatch ? labelMatch[1].trim() : '',
      code: (m[2] ?? '').replace(/\n$/, '')
    }
  }
  return null
}
