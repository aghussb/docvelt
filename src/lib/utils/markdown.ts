import hljs from 'highlight.js'
import DOMPurify from 'isomorphic-dompurify'
import katex from 'katex'
import { Marked, type Tokens } from 'marked'
import type { DocHeading } from '$lib/types/docs'
import { resolveCodeLangIconKey } from '$lib/utils/code-languages'
import { getFileIconClass, looksLikeFileTree, renderFileTreeHtml } from '$lib/utils/file-tree'
import { slugify } from '$lib/utils/slugify'

const CALLOUT_LABELS: Record<string, string> = {
  note: 'Note',
  tip: 'Tip',
  important: 'Important',
  warning: 'Warning',
  caution: 'Caution'
}

/**
 * Strip YAML frontmatter without pulling Node Buffer/gray-matter into client bundles.
 */
export function stripFrontmatter(raw: string): string {
  const normalized = raw.replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) return normalized
  const endIndex = normalized.indexOf('\n---\n', 4)
  if (endIndex === -1) return normalized
  return normalized.slice(endIndex + 5)
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function highlightCode(code: string, lang?: string): string {
  const normalizedLang = (lang ?? '').trim().split(/\s+/)[0]
  if (normalizedLang && hljs.getLanguage(normalizedLang)) {
    return hljs.highlight(code, { language: normalizedLang }).value
  }
  return escapeHtml(code)
}

function resolveLangIcon(lang: string, label: string): string | null {
  return resolveCodeLangIconKey(lang, label)
}

function renderCodeBlockHtml(code: string, rawLang?: string, excalidrawIndex = 0): string {
  const meta = (rawLang ?? '').trim()
  const labelMatch = meta.match(/\[([^\]]+)\]/)
  const label = labelMatch ? labelMatch[1].trim() : ''
  const lang =
    meta
      .replace(/\[[^\]]+\]/g, '')
      .trim()
      .split(/\s+/)[0] || ''

  if (lang.toLowerCase() === 'excalidraw') {
    return `<div class="doc-excalidraw" data-excalidraw="true" data-excalidraw-index="${excalidrawIndex}"><div class="doc-excalidraw-header"><span class="doc-excalidraw-label">Excalidraw Whiteboard</span><button type="button" class="doc-excalidraw-btn" data-open-excalidraw="true">Buka Canvas Excalidraw</button></div><div class="doc-excalidraw-preview" data-excalidraw-preview="true"><pre class="doc-excalidraw-source"><code>${escapeHtml(code)}</code></pre></div></div>\n`
  }

  if (lang.toLowerCase() === 'dbml') {
    return `<div class="doc-dbml" data-dbml="true"><div class="doc-dbml-header"><span class="doc-dbml-label">DBML • dbdiagram.io</span><button type="button" class="doc-dbml-canvas-btn" data-open-dbml-canvas="true">Buka Canvas Interaktif</button></div><div class="doc-mermaid" data-mermaid="true"><pre class="doc-mermaid-source"><code>${escapeHtml(code)}</code></pre></div></div>\n`
  }

  if (lang.toLowerCase() === 'mermaid') {
    return `<div class="doc-mermaid" data-mermaid="true"><pre class="doc-mermaid-source"><code>${escapeHtml(code)}</code></pre></div>\n`
  }

  if (looksLikeFileTree(code, lang)) {
    const treeHtml = renderFileTreeHtml(code)
    if (treeHtml) return treeHtml
  }

  const highlighted = highlightCode(code, lang)
  const className = lang ? ` class="hljs language-${escapeHtml(lang)}"` : ' class="hljs"'
  const headerLabel = label || lang || 'code'
  const headerIcon = resolveLangIcon(lang, label)
  const headerIconHtml = headerIcon
    ? `<span class="doc-ft-icon doc-code-tab-icon ext-${headerIcon}" aria-hidden="true"></span>`
    : ''

  return `<div class="doc-code-block" data-lang="${escapeHtml(lang)}"><div class="doc-code-header"><span class="doc-code-lang">${headerIconHtml}<span>${escapeHtml(headerLabel)}</span></span><button type="button" class="doc-copy-btn" data-copy-code="true" aria-label="Copy code" title="Copy code"></button></div><pre><code${className}>${highlighted}</code></pre></div>\n`
}

/**
 * Transforms Docus custom directives (`::alert{type="tip"}` and `::code-group`)
 * into clean semantic HTML blocks before Marked parses the rest of the document.
 */
function preprocessStepsBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const startMatch = /^::steps(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (!startMatch) {
      out.push(lines[i])
      i++
      continue
    }

    const attrStr = startMatch[1] ?? ''
    const levelMatch = /level="([1-6])"/.exec(attrStr)
    const explicitLevel = levelMatch ? Number.parseInt(levelMatch[1], 10) : null

    const bodyLines: string[] = []
    let depth = 1
    let inFence = false
    i++

    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence) {
        if (/^::[a-z][\w-]*/i.test(line)) {
          depth++
        } else if (/^::\s*$/.test(line)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
      }
      bodyLines.push(line)
      i++
    }

    // Split bodyLines into steps by heading level (respecting code fences)
    let targetLevel = explicitLevel
    if (!targetLevel) {
      let scanFence = false
      for (const l of bodyLines) {
        if (/^```/.test(l.trimStart())) scanFence = !scanFence
        if (scanFence) continue
        const hm = /^(#{2,6})\s+/.exec(l)
        if (hm) {
          targetLevel = hm[1].length
          break
        }
      }
      targetLevel = targetLevel ?? 3
    }

    const stepRegex = new RegExp(`^#{${targetLevel}}\\s+(.+)$`)
    const steps: Array<{ title: string; lines: string[] }> = []
    let current: { title: string; lines: string[] } | null = null
    let splitFence = false

    for (const l of bodyLines) {
      if (/^```/.test(l.trimStart())) {
        splitFence = !splitFence
        if (current) current.lines.push(l)
        continue
      }
      if (!splitFence) {
        const hm = stepRegex.exec(l)
        if (hm) {
          if (current) steps.push(current)
          current = { title: hm[1].trim(), lines: [] }
          continue
        }
      }
      if (current) current.lines.push(l)
    }
    if (current) steps.push(current)

    if (steps.length === 0) {
      out.push(...bodyLines)
      continue
    }

    out.push('<div class="doc-steps" data-steps="true">')
    for (const step of steps) {
      out.push('<div class="doc-step">')
      out.push(`<div class="doc-step-title">${escapeHtml(step.title)}</div>`)
      out.push('<div class="doc-step-body">\n')
      out.push(...step.lines)
      out.push('\n</div>')
      out.push('</div>')
    }
    out.push('</div>\n')
  }

  return out.join('\n')
}

function preprocessTodoBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const startMatch = /^::todo(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (!startMatch) {
      out.push(lines[i])
      i++
      continue
    }

    const attrStr = startMatch[1] ?? ''
    const titleMatch = /title="([^"]*)"/.exec(attrStr)
    const title = (titleMatch?.[1] ?? 'Daftar Todo').trim() || 'Daftar Todo'

    const bodyLines: string[] = []
    let inFence = false
    i++
    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence && /^::\s*$/.test(line)) {
        i++
        break
      }
      bodyLines.push(line)
      i++
    }

    out.push(`<div class="doc-todo-card" data-todo="true" data-todo-title="${escapeHtml(title)}">`)
    out.push('<div class="doc-todo-header no-print">')
    out.push('<div class="doc-todo-header-top">')
    out.push(`<span class="doc-todo-title">${escapeHtml(title)}</span>`)
    out.push(
      '<div class="doc-todo-meta"><span class="doc-todo-status" data-todo-status></span><span class="doc-todo-count" data-todo-count>0/0</span></div>'
    )
    out.push('</div>')
    out.push(
      '<div class="doc-todo-track"><div class="doc-todo-fill" data-todo-fill style="width:0%"></div></div>'
    )
    out.push('</div>')
    out.push('<div class="doc-todo-body">\n')
    out.push(...bodyLines)
    out.push('\n</div>')
    out.push('</div>\n')
  }

  return out.join('\n')
}

function renderCardHtml(rawAttrs: string, rawBody: string): string {
  const attrMap: Record<string, string> = {}
  for (const m of rawAttrs.matchAll(/(\w+)="([^"]*)"/g)) {
    attrMap[m[1]] = m[2]
  }
  const title = (attrMap.title ?? 'Judul Kartu').trim()
  const icon = (attrMap.icon ?? '').trim().toLowerCase()
  const rawTo = (attrMap.to ?? attrMap.href ?? '').trim()
  const isExternal = /^https?:\/\//i.test(rawTo) || attrMap.target === '_blank'
  const safeHref = rawTo ? rawTo : ''

  const iconHtml = icon
    ? `<span class="doc-card-icon" data-card-icon="${escapeHtml(icon)}" aria-hidden="true"></span>`
    : ''
  const arrowHtml = isExternal
    ? `<span class="doc-card-arrow" aria-hidden="true"></span>`
    : safeHref
      ? `<span class="doc-card-arrow doc-card-arrow-internal" aria-hidden="true"></span>`
      : ''

  const inlineParser = new Marked({ gfm: true, breaks: false })
  const bodyHtml = inlineParser.parseInline(rawBody.trim().replace(/\s*\n\s*/g, ' ')) as string

  const inner = `<span class="doc-card-top">${iconHtml}${arrowHtml}</span><span class="doc-card-title">${escapeHtml(title)}</span><span class="doc-card-body">${bodyHtml}</span>`

  if (safeHref) {
    const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
    return `<a class="doc-card" data-card="true" href="${escapeHtml(safeHref)}"${extAttrs}>${inner}</a>`
  }
  return `<div class="doc-card" data-card="true">${inner}</div>`
}

function preprocessCardBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const groupMatch = /^::card-group(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (groupMatch) {
      const attrStr = groupMatch[1] ?? ''
      const colsMatch = /cols="([1-3])"/.exec(attrStr)
      const cols = colsMatch ? colsMatch[1] : '2'
      const bodyLines: string[] = []
      let depth = 1
      let inFence = false
      i++
      while (i < lines.length) {
        const line = lines[i]
        if (/^```/.test(line.trimStart())) {
          inFence = !inFence
          bodyLines.push(line)
          i++
          continue
        }
        if (!inFence) {
          if (/^::[a-z][\w-]*/i.test(line)) {
            depth++
          } else if (/^::\s*$/.test(line)) {
            depth--
            if (depth === 0) {
              i++
              break
            }
          }
        }
        bodyLines.push(line)
        i++
      }
      const processedInner = preprocessCardBlocks(bodyLines.join('\n'))
        .split('\n')
        .map((l) => l.trim())
        .filter(Boolean)
        .join('')
      out.push(
        `<div class="doc-card-group" data-card-group="true" data-cols="${cols}">${processedInner}</div>\n`
      )
      continue
    }

    const cardMatch = /^::card(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (cardMatch) {
      const rawAttrs = cardMatch[1] ?? ''
      const bodyLines: string[] = []
      let inFence = false
      i++
      while (i < lines.length) {
        const line = lines[i]
        if (/^```/.test(line.trimStart())) {
          inFence = !inFence
          bodyLines.push(line)
          i++
          continue
        }
        if (!inFence && /^::\s*$/.test(line)) {
          i++
          break
        }
        bodyLines.push(line)
        i++
      }
      out.push(renderCardHtml(rawAttrs, bodyLines.join('\n')))
      continue
    }

    out.push(lines[i])
    i++
  }

  return out.join('\n')
}

function preprocessCollapsibleBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const startMatch = /^::(?:collapsible|accordion)(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (!startMatch) {
      out.push(lines[i])
      i++
      continue
    }
    const attrStr = startMatch[1] ?? ''
    const title = /title="([^"]*)"/.exec(attrStr)?.[1]?.trim() || 'Detail Tambahan'
    const isOpen = /\bopen(?:="true")?\b/.test(attrStr)
    const bodyLines: string[] = []
    let depth = 1
    let inFence = false
    i++
    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence) {
        if (/^::[a-z][\w-]*/i.test(line)) depth++
        else if (/^::\s*$/.test(line)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
      }
      bodyLines.push(line)
      i++
    }
    out.push(`<details class="doc-collapsible"${isOpen ? ' open' : ''}>`)
    out.push(`<summary class="doc-collapsible-summary">${escapeHtml(title)}</summary>`)
    out.push('<div class="doc-collapsible-body">\n')
    out.push(...bodyLines)
    out.push('\n</div>')
    out.push('</details>\n')
  }
  return out.join('\n')
}

function preprocessTabsBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    if (!/^::tabs\s*$/.test(lines[i])) {
      out.push(lines[i])
      i++
      continue
    }
    const bodyLines: string[] = []
    let depth = 1
    let inFence = false
    i++
    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence) {
        if (/^::[a-z][\w-]*/i.test(line)) depth++
        else if (/^::\s*$/.test(line)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
      }
      bodyLines.push(line)
      i++
    }

    // Parse inner ::tab{label="..." icon="lucide:...|devicon:..."} blocks
    const tabs: Array<{ label: string; icon: string; lines: string[] }> = []
    let j = 0
    while (j < bodyLines.length) {
      const tm = /^::tab(?:\{([^}]*)\})?\s*$/.exec(bodyLines[j])
      if (!tm) {
        j++
        continue
      }
      const attrs = tm[1] ?? ''
      const label = /label="([^"]*)"/.exec(attrs)?.[1]?.trim() || `Tab ${tabs.length + 1}`
      const rawIcon = /icon="([^"]*)"/.exec(attrs)?.[1]?.trim().toLowerCase() || ''
      const icon = /^(lucide|devicon):[a-z0-9-]+$/.test(rawIcon) ? rawIcon : ''
      const tabLines: string[] = []
      let tDepth = 1
      let tFence = false
      j++
      while (j < bodyLines.length) {
        const l = bodyLines[j]
        if (/^```/.test(l.trimStart())) {
          tFence = !tFence
          tabLines.push(l)
          j++
          continue
        }
        if (!tFence) {
          if (/^::[a-z][\w-]*/i.test(l)) tDepth++
          else if (/^::\s*$/.test(l)) {
            tDepth--
            if (tDepth === 0) {
              j++
              break
            }
          }
        }
        tabLines.push(l)
        j++
      }
      tabs.push({ label, icon, lines: tabLines })
    }

    if (tabs.length === 0) {
      out.push(...bodyLines)
      continue
    }

    const renderTabIcon = (icon: string): string => {
      if (!icon) return ''
      const [prefix, name] = icon.split(':')
      const url = `/api/icons/${prefix}/${name}`
      if (prefix === 'lucide') {
        return `<span class="doc-tab-icon is-mask" style="-webkit-mask-image:url('${url}');mask-image:url('${url}');" aria-hidden="true"></span>`
      }
      return `<img class="doc-tab-icon" src="${url}" alt="" width="14" height="14" loading="lazy" />`
    }

    const buttons = tabs
      .map(
        (t, idx) =>
          `<button type="button" class="doc-tab-btn${idx === 0 ? ' is-active' : ''}" data-tab-btn="${idx}">${renderTabIcon(t.icon)}<span>${escapeHtml(t.label)}</span></button>`
      )
      .join('')
    out.push(`<div class="doc-tabs" data-tabs="true"><div class="doc-tabs-header">${buttons}</div>`)
    tabs.forEach((t, idx) => {
      out.push(
        `<div class="doc-tab-panel${idx === 0 ? ' is-active' : ''}" data-tab-panel="${idx}">\n`
      )
      out.push(...t.lines)
      out.push('\n</div>')
    })
    out.push('</div>\n')
  }
  return out.join('\n')
}

function preprocessApiAndChangelogBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const apiMatch = /^::api(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    const clMatch = !apiMatch ? /^::changelog(?:\{([^}]*)\})?\s*$/.exec(lines[i]) : null
    if (!apiMatch && !clMatch) {
      out.push(lines[i])
      i++
      continue
    }

    const bodyLines: string[] = []
    let depth = 1
    let inFence = false
    i++
    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence) {
        if (/^::[a-z][\w-]*/i.test(line)) depth++
        else if (/^::\s*$/.test(line)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
      }
      bodyLines.push(line)
      i++
    }

    if (apiMatch) {
      const attrs = apiMatch[1] ?? ''
      const method = (/method="([^"]*)"/.exec(attrs)?.[1] ?? 'GET').toUpperCase()
      const apiPath = (/path="([^"]*)"/.exec(attrs)?.[1] ?? '/api/example').trim()
      out.push('<div class="doc-api-card" data-api="true">')
      out.push(
        `<div class="doc-api-header"><span class="doc-api-method" data-method="${escapeHtml(method)}">${escapeHtml(method)}</span><code class="doc-api-path">${escapeHtml(apiPath)}</code></div>`
      )
      if (bodyLines.some((l) => l.trim().length > 0)) {
        out.push('<div class="doc-api-body">\n')
        out.push(...bodyLines)
        out.push('\n</div>')
      }
      out.push('</div>\n')
    } else if (clMatch) {
      const attrs = clMatch[1] ?? ''
      const version = (/version="([^"]*)"/.exec(attrs)?.[1] ?? 'v1.0.0').trim()
      const date = (/date="([^"]*)"/.exec(attrs)?.[1] ?? '').trim()
      out.push('<div class="doc-changelog" data-changelog="true">')
      out.push(
        `<div class="doc-changelog-header"><span class="doc-changelog-version">${escapeHtml(version)}</span>${date ? `<span class="doc-changelog-date">${escapeHtml(date)}</span>` : ''}</div>`
      )
      out.push('<div class="doc-changelog-body">\n')
      out.push(...bodyLines)
      out.push('\n</div>')
      out.push('</div>\n')
    }
  }
  return out.join('\n')
}

function preprocessInlineBadges(markdown: string): string {
  const segments = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
  return segments
    .map((seg, i) => {
      if (i % 2 === 1) return seg
      // Support :badge[Label]{color="green"}
      let out = seg.replace(
        /:badge\[([^\]]+)\](?:\{color="([^"]+)"\})?/g,
        (_m, label: string, rawColor?: string) => {
          const color = (rawColor ?? 'gray').toLowerCase()
          return `<span class="doc-badge" data-badge-color="${escapeHtml(color)}">${escapeHtml(label.trim())}</span>`
        }
      )
      // Support ::badge{text="Label" color="green"}
      out = out.replace(/::badge\{([^}]+)\}/g, (_m, rawAttrs: string) => {
        const text = /text="([^"]*)"/.exec(rawAttrs)?.[1]?.trim() ?? 'BADGE'
        const color = (/color="([^"]*)"/.exec(rawAttrs)?.[1] ?? 'gray').toLowerCase()
        return `<span class="doc-badge" data-badge-color="${escapeHtml(color)}">${escapeHtml(text)}</span>`
      })
      return out
    })
    .join('')
}

function preprocessFieldGroupBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    if (!/^::field-group\s*$/.test(lines[i])) {
      out.push(lines[i])
      i++
      continue
    }
    const bodyLines: string[] = []
    let depth = 1
    let inFence = false
    i++
    while (i < lines.length) {
      const line = lines[i]
      if (/^```/.test(line.trimStart())) {
        inFence = !inFence
        bodyLines.push(line)
        i++
        continue
      }
      if (!inFence) {
        if (/^::[a-z][\w-]*/i.test(line)) depth++
        else if (/^::\s*$/.test(line)) {
          depth--
          if (depth === 0) {
            i++
            break
          }
        }
      }
      bodyLines.push(line)
      i++
    }

    const fieldsHtml: string[] = []
    let j = 0
    while (j < bodyLines.length) {
      const fm = /^::field(?:\{([^}]*)\})?\s*$/.exec(bodyLines[j])
      if (!fm) {
        j++
        continue
      }
      const attrs = fm[1] ?? ''
      const name = /name="([^"]*)"/.exec(attrs)?.[1]?.trim() || 'field'
      const type = /type="([^"]*)"/.exec(attrs)?.[1]?.trim() || ''
      const defaultVal = /default="([^"]*)"/.exec(attrs)?.[1]?.trim() || ''
      const required = /\brequired(?:="true")?\b/.test(attrs)
      const descLines: string[] = []
      j++
      while (j < bodyLines.length && !/^::\s*$/.test(bodyLines[j])) {
        descLines.push(bodyLines[j])
        j++
      }
      if (j < bodyLines.length) j++
      const badges = [
        type ? `<span class="doc-field-type">${escapeHtml(type)}</span>` : '',
        required ? '<span class="doc-field-required">required</span>' : '',
        defaultVal
          ? `<span class="doc-field-default">default: ${escapeHtml(defaultVal)}</span>`
          : ''
      ]
        .filter(Boolean)
        .join('')
      const desc = descLines.join('\n').trim()
      fieldsHtml.push(
        `<div class="doc-field" data-field="true"><div class="doc-field-header"><code class="doc-field-name">${escapeHtml(name)}</code>${badges}</div>${desc ? `<div class="doc-field-desc">\n\n${desc}\n\n</div>` : ''}</div>`
      )
    }

    if (fieldsHtml.length === 0) continue
    out.push(
      `<div class="doc-field-group" data-field-group="true">${fieldsHtml.join('\n')}</div>\n`
    )
  }
  return out.join('\n')
}

function preprocessDiffBlocks(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const out: string[] = []
  let i = 0

  while (i < lines.length) {
    const startMatch = /^::diff(?:\{([^}]*)\})?\s*$/.exec(lines[i])
    if (!startMatch) {
      out.push(lines[i])
      i++
      continue
    }
    const title = /title="([^"]*)"/.exec(startMatch[1] ?? '')?.[1]?.trim() || 'Diff'
    const diffLines: string[] = []
    i++
    while (i < lines.length && !/^::\s*$/.test(lines[i])) {
      diffLines.push(lines[i])
      i++
    }
    if (i < lines.length) i++

    const rowsHtml = diffLines
      .map((raw) => {
        const isAdd = raw.startsWith('+')
        const isDel = raw.startsWith('-')
        const cls = isAdd ? ' is-add' : isDel ? ' is-del' : ''
        const marker = isAdd ? '+' : isDel ? '-' : ' '
        const content = isAdd || isDel ? raw.slice(1) : raw
        return `<div class="doc-diff-line${cls}"><span class="doc-diff-sign">${marker}</span><span class="doc-diff-code">${escapeHtml(content)}</span></div>`
      })
      .join('')
    out.push(
      `<div class="doc-diff" data-diff="true"><div class="doc-diff-header"><span>${escapeHtml(title)}</span></div><div class="doc-diff-body">${rowsHtml}</div></div>\n`
    )
  }
  return out.join('\n')
}

function preprocessInlineAbbr(markdown: string): string {
  const inlineParser = new Marked({ gfm: true, breaks: true })
  const pattern = /(:abbr\[([^\]]+)\]\{title="((?:\\"|[^"])*)"\})|(`[^`\n]+`)/g
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  let inFence = false

  return lines
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      return line.replace(pattern, (full, abbrMatch: string, term: string, rawTitle: string) => {
        if (!abbrMatch) return full
        const unescaped = rawTitle.replace(/\\"/g, '"').replace(/\\n/g, '\n').trim()
        const tooltipHtml = inlineParser.parseInline(unescaped) as string
        return `<abbr class="doc-abbr" tabindex="0"><span class="doc-abbr-term">${escapeHtml(term.trim())}</span><span class="doc-abbr-tooltip" role="tooltip">${tooltipHtml}</span></abbr>`
      })
    })
    .join('\n')
}

function preprocessFootnotes(markdown: string): string {
  const defs = new Map<string, string>()
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const bodyLines: string[] = []
  let inFence = false

  for (const line of lines) {
    if (/^```/.test(line.trimStart())) {
      inFence = !inFence
      bodyLines.push(line)
      continue
    }
    if (!inFence) {
      const defMatch = /^\[\^([a-zA-Z0-9_-]+)\]:\s+(.+)$/.exec(line)
      if (defMatch) {
        defs.set(defMatch[1], defMatch[2].trim())
        continue
      }
    }
    bodyLines.push(line)
  }

  if (defs.size === 0) return markdown

  const order: string[] = []
  const body = bodyLines.join('\n')
  const segments = body.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
  const replaced = segments
    .map((seg, idx) => {
      if (idx % 2 === 1) return seg
      return seg.replace(/\[\^([a-zA-Z0-9_-]+)\]/g, (full, id: string) => {
        if (!defs.has(id)) return full
        let num = order.indexOf(id) + 1
        if (num === 0) {
          order.push(id)
          num = order.length
        }
        return `<sup class="doc-footnote-ref" id="fnref-${escapeHtml(id)}"><a href="#fn-${escapeHtml(id)}" data-footnote-ref="${escapeHtml(id)}">[${num}]</a></sup>`
      })
    })
    .join('')

  if (order.length === 0) return body
  const items = order
    .map((id) => {
      const text = defs.get(id) ?? ''
      return `<li id="fn-${escapeHtml(id)}"><span>${escapeHtml(text)}</span> <a href="#fnref-${escapeHtml(id)}" class="doc-footnote-back" data-footnote-back="${escapeHtml(id)}" aria-label="Kembali ke referensi">↩</a></li>`
    })
    .join('')

  return `${replaced}\n\n<section class="doc-footnotes" aria-label="Catatan kaki"><p class="doc-footnotes-label">Catatan Kaki</p><ol>${items}</ol></section>\n`
}

function preprocessEmbedBlocks(markdown: string): string {
  return markdown.replace(/^::embed\{([^}]+)\}\s*$/gm, (_match, rawAttrs: string) => {
    const rawUrl = /url="([^"]*)"/.exec(rawAttrs)?.[1]?.trim() ?? ''
    const title = /title="([^"]*)"/.exec(rawAttrs)?.[1]?.trim() || 'Pratinjau Sematan'
    const heightRaw = Number(/height="(\d+)"/.exec(rawAttrs)?.[1] ?? 420)
    const height = Number.isFinite(heightRaw) ? Math.min(Math.max(heightRaw, 200), 800) : 420
    if (!rawUrl) return ''

    try {
      const u = new URL(rawUrl)
      const host = u.hostname.toLowerCase()
      if (u.protocol === 'https:') {
        // Figma embed
        if (host === 'www.figma.com' || host === 'figma.com') {
          const embedSrc = rawUrl.includes('/embed')
            ? rawUrl
            : `https://www.figma.com/embed?embed_host=docvelt&url=${encodeURIComponent(rawUrl)}`
          return `<div class="doc-embed" data-embed="figma"><div class="doc-embed-header"><span>Figma</span><span>${escapeHtml(title)}</span></div><iframe src="${escapeHtml(embedSrc)}" title="${escapeHtml(title)}" height="${height}" loading="lazy" allowfullscreen></iframe></div>\n`
        }
        // CodePen embed
        if (host === 'codepen.io' || host === 'www.codepen.io') {
          const embedSrc =
            rawUrl.replace('/pen/', '/embed/').replace(/\?.*$/, '') + '?default-tab=result'
          return `<div class="doc-embed" data-embed="codepen"><div class="doc-embed-header"><span>CodePen</span><span>${escapeHtml(title)}</span></div><iframe src="${escapeHtml(embedSrc)}" title="${escapeHtml(title)}" height="${height}" loading="lazy" allowfullscreen></iframe></div>\n`
        }
      }
    } catch {
      // Local or relative audio file fallback
    }

    if (/\.(mp3|wav|ogg|m4a|flac)(\?.*)?$/i.test(rawUrl)) {
      return `<div class="doc-audio-card" data-audio="true"><div class="doc-audio-title">${escapeHtml(title)}</div><audio controls preload="metadata" src="${escapeHtml(rawUrl)}"></audio></div>\n`
    }

    return ''
  })
}

function preprocessCustomDirectives(markdown: string): string {
  let result = preprocessFootnotes(
    preprocessInlineAbbr(
      preprocessInlineBadges(
        preprocessEmbedBlocks(
          preprocessDiffBlocks(
            preprocessFieldGroupBlocks(
              preprocessApiAndChangelogBlocks(
                preprocessTabsBlocks(
                  preprocessCollapsibleBlocks(
                    preprocessCardBlocks(preprocessTodoBlocks(preprocessStepsBlocks(markdown)))
                  )
                )
              )
            )
          )
        )
      )
    )
  )

  // 0. ::file{url="/files/..." name="..." size="..." date="..."} downloadable attachment card
  result = result.replace(/^::file\{([^}]+)\}\s*$/gm, (_match, rawAttrs: string) => {
    const attrMap: Record<string, string> = {}
    for (const m of rawAttrs.matchAll(/(\w+)="([^"]*)"/g)) {
      attrMap[m[1]] = m[2]
    }
    const url = (attrMap.url ?? '').trim()
    const name = (attrMap.name ?? url.split('/').pop() ?? 'file').trim()
    const size = (attrMap.size ?? '').trim()
    const date = (attrMap.date ?? '').trim()
    if (!url || (!url.startsWith('/files/') && !/^https?:\/\//i.test(url))) {
      return _match
    }
    const ext = name.includes('.') ? (name.split('.').pop() ?? '').toLowerCase() : ''
    const iconClass = getFileIconClass(name)
    const metaParts = [size, date].filter(Boolean).join(' • ')
    const metaHtml = metaParts
      ? `<span class="doc-file-card-meta">${escapeHtml(metaParts)}</span>`
      : ''
    return `\n<div class="doc-file-card" data-file-card="true" data-file-url="${escapeHtml(url)}" data-file-name="${escapeHtml(name)}" data-file-size="${escapeHtml(size)}" data-file-date="${escapeHtml(date)}" data-file-ext="${escapeHtml(ext)}" role="button" tabindex="0" title="Klik untuk preview ${escapeHtml(name)}"><span class="doc-ft-icon doc-file-card-icon ${iconClass}" aria-hidden="true"></span><span class="doc-file-card-body"><span class="doc-file-card-name">${escapeHtml(name)}</span>${metaHtml}</span><a href="${escapeHtml(url)}" download="${escapeHtml(name)}" class="doc-file-card-action" data-file-download="true" aria-label="Unduh ${escapeHtml(name)}" title="Unduh ${escapeHtml(name)}"></a></div>\n`
  })

  // 1. ::alert{type="note|tip|important|warning|caution" title="..." color="..."} ... ::
  result = result.replace(
    /^::alert(?:\{([^}]*)\})?\s*\n([\s\S]*?)^::\s*$/gm,
    (_match, rawAttrs: string | undefined, inner: string) => {
      const attrs = rawAttrs ?? ''
      const rawType = /type="([^"]+)"/.exec(attrs)?.[1] ?? 'note'
      const customTitle = /title="([^"]*)"/.exec(attrs)?.[1]?.trim() ?? ''
      const customColor = /color="([^"]+)"/.exec(attrs)?.[1]?.trim().toLowerCase() ?? ''
      const kind = rawType.toLowerCase()
      const validKind = kind in CALLOUT_LABELS ? kind : 'note'

      if (kind !== 'custom' && !customTitle && !customColor) {
        const lines = inner
          .trim()
          .split('\n')
          .map((line) => `> ${line}`)
          .join('\n')
        return `> [!${validKind.toUpperCase()}]\n${lines}\n`
      }

      const ALLOWED_COLOR_PRESETS: Record<string, string> = {
        sky: '#0ea5e9',
        blue: '#3b82f6',
        emerald: '#10b981',
        green: '#10b981',
        violet: '#8b5cf6',
        purple: '#a855f7',
        amber: '#f59e0b',
        yellow: '#eab308',
        rose: '#f43f5e',
        red: '#ef4444',
        orange: '#f97316',
        pink: '#ec4899',
        cyan: '#06b6d4',
        gray: '#64748b'
      }
      const resolvedHex =
        ALLOWED_COLOR_PRESETS[customColor] ??
        (/^#[0-9a-f]{6}$/i.test(customColor) ? customColor : '')
      const styleAttr = resolvedHex ? ` style="--callout-custom: ${escapeHtml(resolvedHex)};"` : ''
      const colorAttr = resolvedHex ? ` data-callout-custom="true"` : ''
      const label = escapeHtml(customTitle || CALLOUT_LABELS[validKind])
      return `<aside class="doc-callout" data-callout="${validKind}"${colorAttr}${styleAttr}><div class="doc-callout-title">${label}</div><div class="doc-callout-body">\n\n${inner.trim()}\n\n</div></aside>\n`
    }
  )

  // 2. ::code-group ... :: containing fenced code blocks with optional [filename]
  result = result.replace(/^::code-group\s*\n([\s\S]*?)^::\s*$/gm, (_match, inner: string) => {
    const blocks: Array<{ lang: string; label: string; code: string }> = []
    const fenceRegex = /```([^\n]*)\n([\s\S]*?)```/g
    for (const m of inner.matchAll(fenceRegex)) {
      const meta = (m[1] ?? '').trim()
      const labelMatch = meta.match(/\[([^\]]+)\]/)
      const lang =
        meta
          .replace(/\[[^\]]+\]/g, '')
          .trim()
          .split(/\s+/)[0] || 'text'
      const label = labelMatch ? labelMatch[1].trim() : lang
      blocks.push({ lang, label, code: (m[2] ?? '').replace(/\n$/, '') })
    }

    if (blocks.length === 0) return inner

    const tabsHtml = blocks
      .map((b, idx) => {
        const icon = resolveLangIcon(b.lang, b.label)
        const iconHtml = icon
          ? `<span class="doc-ft-icon doc-code-tab-icon ext-${icon}" aria-hidden="true"></span>`
          : ''
        return `<button type="button" class="doc-code-tab${idx === 0 ? ' is-active' : ''}" data-code-tab="${idx}">${iconHtml}<span>${escapeHtml(b.label)}</span></button>`
      })
      .join('')

    const panelsHtml = blocks
      .map((b, idx) => {
        const highlighted = highlightCode(b.code, b.lang)
        const cls = b.lang ? ` class="hljs language-${escapeHtml(b.lang)}"` : ' class="hljs"'
        return `<div class="doc-code-panel${idx === 0 ? ' is-active' : ''}" data-code-panel="${idx}"><button type="button" class="doc-copy-btn doc-copy-btn-floating" data-copy-code="true" aria-label="Copy code" title="Copy code"></button><pre><code${cls}>${highlighted}</code></pre></div>`
      })
      .join('')

    return `<div class="doc-code-group" data-code-group="true"><div class="doc-code-tabs">${tabsHtml}</div>${panelsHtml}</div>\n`
  })

  // 3. Obsidian-style Wiki-links: [[slug]] or [[slug|Label]]
  // Skip fenced code blocks & inline code so examples stay intact
  const segments = result.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
  result = segments
    .map((seg, i) => {
      if (i % 2 === 1) return seg
      return seg.replace(
        /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g,
        (_m, rawSlug: string, rawLabel?: string) => {
          const cleanSlug = rawSlug.trim().replace(/^\/+|\/+$/g, '')
          const label = (rawLabel ?? cleanSlug.split('/').pop() ?? cleanSlug).trim()
          return `[${label}](/docs/${cleanSlug})`
        }
      )
    })
    .join('')

  // 4. LaTeX Math & Physics via KaTeX (skip fenced code blocks & inline code)
  const mathSegments = result.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
  result = mathSegments
    .map((seg, i) => {
      if (i % 2 === 1) return seg
      // Block math: $$ ... $$
      let out = seg.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
        try {
          const rendered = katex.renderToString(expr.trim(), {
            displayMode: true,
            throwOnError: false,
            strict: false
          })
          return `\n<div class="doc-math-block">${rendered}</div>\n`
        } catch {
          return `<div class="doc-math-block">${escapeHtml(expr)}</div>`
        }
      })
      // Inline math: $ ... $ (ignore prices like $100 followed by space)
      out = out.replace(/(?<!\\)\$(?!\s)([^$\n]+?)(?<!\s)\$/g, (_m, expr: string) => {
        try {
          return katex.renderToString(expr.trim(), {
            displayMode: false,
            throwOnError: false,
            strict: false
          })
        } catch {
          return escapeHtml(expr)
        }
      })
      return out
    })
    .join('')

  return result
}

export interface RenderedMarkdown {
  html: string
  headings: DocHeading[]
}

export interface RenderMarkdownOptions {
  /**
   * Relative path of the markdown file from `content/`, e.g.
   * `boilerplate-rule/fe-sveltekit/01-project-structure.md`
   */
  currentFilePath?: string
  /**
   * Allow temporary `blob:` URLs (used ONLY in editor live preview before saving).
   */
  allowBlobUrls?: boolean
}

function resolveRelativeMdHref(href: string, currentFilePath?: string): string {
  if (!href || !currentFilePath) return href
  const trimmed = href.trim()
  if (
    trimmed.startsWith('#') ||
    trimmed.startsWith('/') ||
    /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(trimmed)
  ) {
    return href
  }

  const hashIdx = trimmed.indexOf('#')
  const queryIdx = trimmed.indexOf('?')
  let splitIdx = trimmed.length
  if (hashIdx !== -1) splitIdx = Math.min(splitIdx, hashIdx)
  if (queryIdx !== -1) splitIdx = Math.min(splitIdx, queryIdx)

  const rawPath = trimmed.slice(0, splitIdx)
  const suffix = trimmed.slice(splitIdx)

  if (!/\.md$/i.test(rawPath)) return href

  const normalizedCurrent = currentFilePath.replace(/\\/g, '/').replace(/^\/+/, '')
  const lastSlash = normalizedCurrent.lastIndexOf('/')
  const baseDir = lastSlash >= 0 ? normalizedCurrent.slice(0, lastSlash) : ''

  const combined = baseDir ? `${baseDir}/${rawPath}` : rawPath
  const parts = combined.split('/')
  const resolved: string[] = []

  for (const part of parts) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (resolved.length === 0) return href
      resolved.pop()
      continue
    }
    resolved.push(part)
  }

  if (resolved.length === 0) return href
  const slugPath = resolved.join('/').replace(/\.md$/i, '')
  return `/docs/${slugPath}${suffix}`
}

export function renderMarkdown(
  markdownInput: string,
  options?: RenderMarkdownOptions
): RenderedMarkdown {
  const headings: DocHeading[] = []
  const slugCounts = new Map<string, number>()
  let excalidrawCounter = 0

  const prepared = preprocessCustomDirectives(stripFrontmatter(markdownInput))

  const marked = new Marked({
    gfm: true,
    breaks: false
  })

  marked.use({
    renderer: {
      heading(
        this: { parser: { parseInline: (tokens: Tokens.Heading['tokens']) => string } },
        token: Tokens.Heading
      ) {
        const innerHtml = this.parser.parseInline(token.tokens)
        const plainText = innerHtml
          .replace(/<[^>]+>/g, '')
          .replace(/&amp;/g, '&')
          .replace(/&lt;/g, '<')
          .replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"')
          .replace(/&#39;/g, "'")
          .trim()
        const baseId = slugify(plainText) || 'section'
        const count = slugCounts.get(baseId) ?? 0
        slugCounts.set(baseId, count + 1)
        const id = count === 0 ? baseId : `${baseId}-${count}`

        if (token.depth >= 2 && token.depth <= 4) {
          headings.push({
            id,
            text: plainText,
            depth: token.depth
          })
          return `<h${token.depth} id="${escapeHtml(id)}" class="doc-heading"><a href="#${escapeHtml(id)}" class="doc-heading-anchor" data-heading-anchor="true" aria-label="Salin tautan ke ${escapeHtml(plainText)}" title="Salin tautan #${escapeHtml(id)}">#</a>${innerHtml}</h${token.depth}>\n`
        }

        return `<h${token.depth} id="${escapeHtml(id)}">${innerHtml}</h${token.depth}>\n`
      },
      link(
        this: { parser: { parseInline: (tokens: Tokens.Link['tokens']) => string } },
        token: Tokens.Link
      ) {
        const text = this.parser.parseInline(token.tokens)
        const resolvedHref = resolveRelativeMdHref(token.href, options?.currentFilePath)
        const titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : ''
        const isExternal = /^https?:\/\//i.test(resolvedHref)
        const extAttrs = isExternal ? ' target="_blank" rel="noopener noreferrer"' : ''
        return `<a href="${escapeHtml(resolvedHref)}"${titleAttr}${extAttrs}>${text}</a>`
      },
      code(token: Tokens.Code) {
        const lang = (token.lang ?? '').trim().split(/\s+/)[0]?.toLowerCase()
        if (lang === 'excalidraw') {
          return renderCodeBlockHtml(token.text, token.lang, excalidrawCounter++)
        }
        return renderCodeBlockHtml(token.text, token.lang)
      },
      blockquote(
        this: { parser: { parse: (tokens: Tokens.Blockquote['tokens']) => string } },
        token: Tokens.Blockquote
      ) {
        const innerHtml = this.parser.parse(token.tokens)
        const match = innerHtml.match(
          /^\s*<p>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*(?:<br\s*\/?>|\n)?([\s\S]*)$/i
        )

        if (match) {
          const kind = match[1].toLowerCase()
          const label = CALLOUT_LABELS[kind] ?? kind
          const rest = `<p>${match[2]}`
          return `<aside class="doc-callout" data-callout="${kind}"><div class="doc-callout-title">${label}</div><div class="doc-callout-body">${rest}</div></aside>\n`
        }

        return `<blockquote>${innerHtml}</blockquote>\n`
      }
    }
  })

  const rawHtml = marked.parse(prepared)
  const htmlString = (typeof rawHtml === 'string' ? rawHtml : '').replace(
    /<table>([\s\S]*?)<\/table>/g,
    '<div class="doc-table-wrap" data-table-wrap="true"><table>$1</table></div>'
  )

  const sanitizeOptions: Parameters<typeof DOMPurify.sanitize>[1] = {
    ...(options?.allowBlobUrls
      ? {
          ALLOWED_URI_REGEXP:
            /^(?:(?:(?:f|ht)tps?|mailto|tel|callto|sms|cid|xmpp|blob):|[^a-z]|[a-z+.-]+(?:[^a-z+.-:]|$))/i
        }
      : {}),
    ADD_TAGS: [
      'button',
      'aside',
      'details',
      'summary',
      'abbr',
      'section',
      'u',
      'sub',
      'sup',
      'video',
      'audio',
      'source',
      'iframe',
      'math',
      'semantics',
      'mrow',
      'mi',
      'mo',
      'mn',
      'msup',
      'msub',
      'msubsup',
      'mfrac',
      'msqrt',
      'mroot',
      'mover',
      'munder',
      'munderover',
      'mtable',
      'mtr',
      'mtd',
      'mtext',
      'mspace',
      'annotation'
    ],
    ADD_ATTR: [
      'data-callout',
      'data-callout-custom',
      'style',
      'data-lang',
      'data-lang-icon',
      'data-excalidraw',
      'data-excalidraw-index',
      'data-open-excalidraw',
      'data-excalidraw-preview',
      'data-dbml',
      'data-open-dbml-canvas',
      'data-mermaid',
      'data-copy-code',
      'data-code-group',
      'data-code-tab',
      'data-code-panel',
      'data-heading-anchor',
      'data-steps',
      'data-todo',
      'data-todo-title',
      'data-todo-status',
      'data-todo-count',
      'data-todo-fill',
      'data-card',
      'data-card-group',
      'data-card-icon',
      'data-cols',
      'data-tabs',
      'data-tab-btn',
      'data-tab-panel',
      'data-api',
      'data-method',
      'data-changelog',
      'data-badge-color',
      'data-tooltip',
      'data-diff',
      'data-field-group',
      'data-field',
      'data-footnote-ref',
      'data-footnote-back',
      'data-embed',
      'data-audio',
      'data-filetree',
      'data-ft-toggle-all',
      'data-table-wrap',
      'data-file-card',
      'data-file-url',
      'data-file-name',
      'data-file-size',
      'data-file-date',
      'data-file-ext',
      'data-file-download',
      'role',
      'tabindex',
      'download',
      'open',
      'target',
      'rel',
      'type',
      'controls',
      'preload',
      'playsinline',
      'muted',
      'loop',
      'poster',
      'width',
      'height',
      'src',
      'frameborder',
      'allow',
      'allowfullscreen',
      'referrerpolicy',
      'aria-label',
      'title',
      'aria-hidden',
      'encoding',
      'xmlns',
      'display',
      'style'
    ]
  }
  const sanitizedRaw = DOMPurify.sanitize(htmlString, sanitizeOptions)

  // Security: keep only trusted embed iframes (YouTube, Figma, CodePen)
  const sanitized = sanitizedRaw.replace(/<iframe\b([^>]*)>[\s\S]*?<\/iframe>/gi, (full, attrs) => {
    const srcMatch = /\bsrc="([^"]+)"/i.exec(attrs)
    if (!srcMatch) return ''
    try {
      const u = new URL(srcMatch[1])
      const host = u.hostname.toLowerCase()
      if (
        u.protocol === 'https:' &&
        (host === 'www.youtube.com' ||
          host === 'youtube.com' ||
          host === 'www.youtube-nocookie.com' ||
          host === 'youtube-nocookie.com' ||
          host === 'www.figma.com' ||
          host === 'figma.com' ||
          host === 'codepen.io' ||
          host === 'www.codepen.io')
      ) {
        return full
      }
    } catch {
      return ''
    }
    return ''
  })

  return {
    html: sanitized,
    headings
  }
}
