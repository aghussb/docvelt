/**
 * Lazily renders `.doc-excalidraw` preview placeholders as crisp SVG
 * using `@excalidraw/excalidraw`'s built-in `exportToSvg` (client-only).
 */
export async function renderExcalidrawDiagrams(
  container: HTMLElement,
  isDark: boolean
): Promise<void> {
  const blocks = Array.from(
    container.querySelectorAll<HTMLElement>('.doc-excalidraw[data-excalidraw]')
  )
  if (blocks.length === 0) return

  const { exportToSvg } = await import('@excalidraw/excalidraw')

  for (const block of blocks) {
    const previewEl = block.querySelector<HTMLElement>('[data-excalidraw-preview]')
    if (!previewEl) continue

    const rawSource =
      block.dataset.excalidrawSource ??
      previewEl.querySelector('code')?.textContent ??
      previewEl.textContent ??
      ''
    const trimmed = rawSource.trim()
    if (!trimmed) continue

    block.dataset.excalidrawSource = trimmed

    try {
      const parsed = JSON.parse(trimmed) as {
        elements?: unknown[]
        appState?: Record<string, unknown>
        files?: Record<string, unknown>
      }
      const elements = Array.isArray(parsed.elements) ? parsed.elements : []

      if (elements.length === 0) {
        previewEl.innerHTML =
          '<p class="doc-excalidraw-empty">Canvas kosong — klik <strong>Buka Canvas Excalidraw</strong> untuk mulai menggambar.</p>'
        previewEl.classList.remove('is-error')
        continue
      }

      const svg = await exportToSvg({
        elements: elements as never,
        appState: {
          ...(parsed.appState ?? {}),
          exportWithDarkMode: isDark,
          exportBackground: false,
          viewBackgroundColor: isDark ? '#111113' : '#f8fafc'
        },
        files: (parsed.files ?? null) as never,
        exportPadding: 20
      })

      svg.style.maxWidth = '100%'
      svg.style.height = 'auto'
      svg.style.display = 'block'

      previewEl.innerHTML = ''
      previewEl.appendChild(svg)
      previewEl.classList.remove('is-error')
      previewEl.classList.add('is-rendered')
    } catch (err) {
      previewEl.classList.add('is-error')
      previewEl.classList.remove('is-rendered')
      const message = err instanceof Error ? err.message : 'JSON Excalidraw tidak valid'
      previewEl.textContent = `Excalidraw error: ${message}`
    }
  }
}

/**
 * Replaces the Nth real fenced ```excalidraw ... ``` block (must start at beginning of line).
 */
export function replaceExcalidrawBlock(
  rawDoc: string,
  targetIndex: number,
  nextJson: string
): string {
  let current = 0
  return rawDoc.replace(/^```excalidraw[^\n]*\n([\s\S]*?)^```[ \t]*$/gm, (fullMatch) => {
    if (current++ === targetIndex) {
      return `\`\`\`excalidraw\n${nextJson}\n\`\`\``
    }
    return fullMatch
  })
}
