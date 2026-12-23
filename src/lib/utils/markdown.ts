import hljs from 'highlight.js'
import DOMPurify from 'isomorphic-dompurify'
import katex from 'katex'
import { Marked, type Tokens } from 'marked'
import type { DocHeading } from '$lib/types/docs'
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

  return `<div class="doc-code-block" data-lang="${escapeHtml(lang)}"><div class="doc-code-header"><span class="doc-code-lang">${escapeHtml(headerLabel)}</span><button type="button" class="doc-copy-btn" data-copy-code="true" aria-label="Copy code" title="Copy code"></button></div><pre><code${className}>${highlighted}</code></pre></div>\n`
}

/**
 * Transforms Docus custom directives (`::alert{type="tip"}` and `::code-group`)
 * into clean semantic HTML blocks before Marked parses the rest of the document.
 */
function preprocessCustomDirectives(markdown: string): string {
  let result = markdown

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

  // 1. ::alert{type="note|tip|important|warning|caution"} ... ::
  result = result.replace(
    /^::alert(?:\{type="([^"]+)"\})?\s*\n([\s\S]*?)^::\s*$/gm,
    (_match, rawType: string | undefined, inner: string) => {
      const kind = (rawType ?? 'note').toLowerCase()
      const validKind = kind in CALLOUT_LABELS ? kind : 'note'
      const lines = inner
        .trim()
        .split('\n')
        .map((line) => `> ${line}`)
        .join('\n')
      return `> [!${validKind.toUpperCase()}]\n${lines}\n`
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

    const resolveLangIcon = (lang: string, label: string): string | null => {
      const l = lang.toLowerCase()
      const lbl = label.toLowerCase()
      const key = `${l} ${lbl}`
      if (l === 'ts' || l === 'typescript' || lbl.includes('typescript') || lbl.endsWith('.ts'))
        return 'ts'
      if (l === 'js' || l === 'javascript' || lbl.includes('javascript') || lbl.endsWith('.js'))
        return 'js'
      if (l === 'mjs' || lbl.endsWith('.mjs')) return 'mjs'
      if (l === 'cjs' || lbl.endsWith('.cjs')) return 'cjs'
      if (l === 'py' || l === 'python' || lbl.includes('python') || lbl.endsWith('.py')) return 'py'
      if (l === 'go' || l === 'golang' || lbl === 'go' || lbl.endsWith('.go')) return 'go'
      if (l === 'rs' || l === 'rust' || lbl.includes('rust') || lbl.endsWith('.rs')) return 'rs'
      if (l === 'svelte' || lbl.endsWith('.svelte')) return 'svelte'
      if (l === 'vue' || lbl.endsWith('.vue')) return 'vue'
      if (l === 'html' || lbl.endsWith('.html')) return 'html'
      if (l === 'scss' || lbl.endsWith('.scss')) return 'scss'
      if (l === 'css' || lbl.endsWith('.css')) return 'css'
      if (l === 'json' || l === 'jsonc' || lbl.endsWith('.json')) return 'json'
      if (lbl.includes('npm') || lbl.includes('pnpm') || lbl.includes('yarn')) return 'npm'
      if (
        l === 'sh' ||
        l === 'bash' ||
        l === 'zsh' ||
        l === 'shell' ||
        l === 'console' ||
        l === 'terminal' ||
        lbl.includes('bash')
      )
        return 'sh'
      if (l === 'sql' || l === 'postgres' || l === 'mysql' || lbl.endsWith('.sql')) return 'sql'
      if (l === 'yaml' || l === 'yml' || lbl.endsWith('.yml') || lbl.endsWith('.yaml'))
        return 'yaml'
      if (l === 'toml' || lbl.endsWith('.toml')) return 'toml'
      if (l === 'md' || l === 'markdown' || lbl.endsWith('.md')) return 'md'
      if (l === 'mdx' || lbl.endsWith('.mdx')) return 'mdx'
      if (l === 'php' || lbl.endsWith('.php')) return 'php'
      if (l === 'xml' || lbl.endsWith('.xml')) return 'xml'
      if (l === 'graphql' || l === 'gql' || lbl.endsWith('.graphql')) return 'graphql'
      if (l === 'prisma' || lbl.endsWith('.prisma')) return 'prisma'
      if (l === 'docker' || l === 'dockerfile' || key.includes('dockerfile')) return 'docker'
      return null
    }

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

  const sanitized = DOMPurify.sanitize(htmlString, {
    ADD_TAGS: [
      'button',
      'aside',
      'details',
      'summary',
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
      'aria-label',
      'title',
      'aria-hidden',
      'encoding',
      'xmlns',
      'display',
      'style'
    ]
  })

  return {
    html: sanitized,
    headings
  }
}
