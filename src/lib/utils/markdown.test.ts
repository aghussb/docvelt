import { describe, expect, it } from 'vitest'
import { renderMarkdown } from './markdown'

describe('renderMarkdown custom directives', () => {
  it('renders ::tabs with lucide mask and devicon img using local icon cache', () => {
    const md = [
      '::tabs',
      '',
      '::tab{label="Panduan" icon="lucide:book-open"}',
      'Isi panduan.',
      '::',
      '',
      '::tab{label="Svelte" icon="devicon:svelte"}',
      'Isi svelte.',
      '::',
      '',
      '::'
    ].join('\n')

    const { html } = renderMarkdown(md)
    expect(html).toContain('doc-tabs')
    expect(html).toContain('/api/icons/lucide/book-open')
    expect(html).toContain('is-mask')
    expect(html).toContain('/api/icons/devicon/svelte')
    expect(html).toContain('<img')
  })

  it('ignores invalid icon prefixes on ::tab', () => {
    const md = '::tabs\n\n::tab{label="Test" icon="evil:javascript:alert(1)"}\nBody\n::\n\n::'
    const { html } = renderMarkdown(md)
    expect(html).not.toContain('javascript:alert')
    expect(html).not.toContain('/api/icons/evil')
  })

  it('renders :abbr with inline Markdown inside tooltip', () => {
    const md =
      'Gunakan :abbr[SSR]{title="**Server-Side Rendering**\\nLihat `load()` di [SvelteKit](https://svelte.dev/docs/kit)"}.'
    const { html } = renderMarkdown(md)
    expect(html).toContain('doc-abbr-tooltip')
    expect(html).toContain('<strong>Server-Side Rendering</strong>')
    expect(html).toContain('<code>load()</code>')
    expect(html).toContain('href="https://svelte.dev/docs/kit"')
  })

  it('renders custom ::alert with custom color attribute', () => {
    const md = '::alert{type="custom" title="Penting" color="#a855f7"}\nPesan khusus.\n::'
    const { html } = renderMarkdown(md)
    expect(html).toContain('data-callout-custom="true"')
    expect(html).toContain('#a855f7')
    expect(html).toContain('Penting')
    expect(html).toContain('Pesan khusus.')
  })

  it('renders ::todo interactive card with progress counts', () => {
    const md = '::todo{title="Rilis"}\n\n- [x] Build\n- [ ] Deploy\n\n::'
    const { html } = renderMarkdown(md)
    expect(html).toContain('doc-todo-card')
    expect(html).toContain('data-todo-count')
    expect(html).toContain('Rilis')
    expect(html).toContain('type="checkbox"')
    expect(html).toContain('Build')
    expect(html).toContain('Deploy')
  })

  it('renders ::diff with added, deleted, and context lines', () => {
    const md =
      '::diff{title="config.ts"}\n  const a = 1\n- const port = 3000\n+ const port = 3479\n::'
    const { html } = renderMarkdown(md)
    expect(html).toContain('doc-diff')
    expect(html).toContain('config.ts')
    expect(html).toContain('is-del')
    expect(html).toContain('is-add')
  })

  it('renders ::api and ::field-group directives', () => {
    const md = [
      '::api{method="POST" path="/api/v1/items"}',
      'Membuat item baru.',
      '::',
      '',
      '::field-group',
      '::field{name="apiKey" type="string" required="true" default="none"}',
      'Kunci autentikasi.',
      '::',
      '::'
    ].join('\n')
    const { html } = renderMarkdown(md)
    expect(html).toContain('doc-api-card')
    expect(html).toContain('data-method="POST"')
    expect(html).toContain('/api/v1/items')
    expect(html).toContain('doc-field-group')
    expect(html).toContain('apiKey')
    expect(html).toContain('doc-field-required')
  })

  it('sanitizes dangerous HTML via DOMPurify', () => {
    const md = 'Halo <script>alert(1)</script> <img src="x" onerror="alert(2)" />'
    const { html } = renderMarkdown(md)
    expect(html).not.toContain('<script')
    expect(html).not.toContain('onerror=')
  })
})
