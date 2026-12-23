<script lang="ts">
  import { onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import { apiFetchFileBlob } from '$lib/api/docs'
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideDownload from '$lib/components/icons/lucide/LucideDownload.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'
  import { getFileIconClass } from '$lib/utils/file-tree'

  type PreviewKind =
    'pdf' | 'docx' | 'sheet' | 'pptx' | 'zip' | 'text' | 'audio' | 'video' | 'unsupported'

  const payload = $derived(uiStore.filePreview)
  const ext = $derived((payload?.ext ?? '').toLowerCase())

  const previewKind = $derived.by((): PreviewKind => {
    if (ext === 'pdf') return 'pdf'
    if (ext === 'docx') return 'docx'
    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'sheet'
    if (ext === 'pptx') return 'pptx'
    if (ext === 'zip') return 'zip'
    if (['txt', 'md', 'json', 'xml', 'sql', 'yaml', 'yml'].includes(ext)) return 'text'
    if (['mp3', 'wav'].includes(ext)) return 'audio'
    if (['mp4', 'webm'].includes(ext)) return 'video'
    return 'unsupported'
  })

  const inlineUrl = $derived(payload ? `${payload.url}?inline=1` : '')

  let panelRef = $state<HTMLElement>()
  let audioEl = $state<HTMLAudioElement | null>(null)
  let loading = $state(false)
  let errorMsg = $state('')

  interface SheetGridData {
    rows: string[][]
    formulas: string[][]
    colCount: number
  }

  // Parsed states for each preview type
  let docxHtml = $state('')
  let highlightedCode = $state('')
  let sheetNames = $state<string[]>([])
  let activeSheet = $state('')
  let sheetGridMap = $state<Record<string, SheetGridData>>({})
  let selectedCell = $state<{ r: number; c: number }>({ r: 0, c: 0 })
  interface ZipEntryItem {
    path: string
    name: string
    dir: boolean
    size: string
    date: string
    ext: string
    getBlob: () => Promise<Blob>
    getText: () => Promise<string>
  }

  let pptxSlides = $state<Array<{ index: number; lines: string[] }>>([])
  let zipEntries = $state<ZipEntryItem[]>([])
  let activeZipEntry = $state<{ name: string; html: string } | null>(null)

  function formatZipBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace(/\.0$/, '')} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2).replace(/\.?0+$/, '')} MB`
  }

  async function previewZipEntry(entry: ZipEntryItem) {
    if (entry.dir) return
    const textExts = [
      'txt',
      'md',
      'json',
      'xml',
      'sql',
      'yaml',
      'yml',
      'csv',
      'ts',
      'js',
      'css',
      'html'
    ]
    if (!textExts.includes(entry.ext)) {
      await downloadZipEntry(entry)
      return
    }
    let text = await entry.getText()
    if (entry.ext === 'json') {
      try {
        text = JSON.stringify(JSON.parse(text), null, 2)
      } catch {
        // keep raw
      }
    }
    const { default: hljs } = await import('highlight.js')
    const lang = langFromExt(entry.ext)
    const html =
      lang && hljs.getLanguage(lang)
        ? hljs.highlight(text, { language: lang }).value
        : text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    activeZipEntry = { name: entry.path, html }
  }

  async function downloadZipEntry(entry: ZipEntryItem) {
    const blob = await entry.getBlob()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = entry.name
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  function colIndexToLetter(index: number): string {
    let result = ''
    let n = index
    while (n >= 0) {
      result = String.fromCharCode((n % 26) + 65) + result
      n = Math.floor(n / 26) - 1
    }
    return result
  }

  const activeGrid = $derived(sheetGridMap[activeSheet] ?? null)
  const selectedCellRef = $derived(`${colIndexToLetter(selectedCell.c)}${selectedCell.r + 1}`)
  const selectedCellFormula = $derived.by(() => {
    const grid = activeGrid
    if (!grid) return ''
    const f = grid.formulas[selectedCell.r]?.[selectedCell.c]
    if (f) return `=${f}`
    return grid.rows[selectedCell.r]?.[selectedCell.c] ?? ''
  })

  onClickOutside(
    () => panelRef,
    () => {
      if (payload) uiStore.closeFilePreview()
    }
  )

  function stopAudio() {
    if (!audioEl) return
    audioEl.pause()
    audioEl.currentTime = 0
  }

  function langFromExt(fileExt: string): string {
    if (fileExt === 'yml') return 'yaml'
    if (fileExt === 'md') return 'markdown'
    if (fileExt === 'txt') return 'plaintext'
    return fileExt
  }

  $effect(() => {
    const p = payload
    const kind = previewKind
    if (!p) return

    docxHtml = ''
    highlightedCode = ''
    sheetNames = []
    activeSheet = ''
    sheetGridMap = {}
    selectedCell = { r: 0, c: 0 }
    pptxSlides = []
    zipEntries = []
    activeZipEntry = null
    errorMsg = ''

    if (kind === 'pdf' || kind === 'audio' || kind === 'video' || kind === 'unsupported') {
      loading = false
      return
    }

    const controller = new AbortController()
    loading = true

    void (async () => {
      try {
        const blob = await apiFetchFileBlob(p.url, controller.signal)
        if (controller.signal.aborted) return

        if (kind === 'text') {
          let text = await blob.text()
          if (p.ext === 'json') {
            try {
              text = JSON.stringify(JSON.parse(text), null, 2)
            } catch {
              // keep raw text if invalid JSON
            }
          }
          const { default: hljs } = await import('highlight.js')
          const lang = langFromExt(p.ext)
          if (lang && hljs.getLanguage(lang)) {
            highlightedCode = hljs.highlight(text, { language: lang }).value
          } else {
            highlightedCode = text
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
          }
        } else if (kind === 'docx') {
          const buffer = await blob.arrayBuffer()
          const [mammothMod, purifyMod] = await Promise.all([
            import('mammoth'),
            import('isomorphic-dompurify')
          ])
          const result = await mammothMod.default.convertToHtml({ arrayBuffer: buffer })
          docxHtml = purifyMod.default.sanitize(result.value)
        } else if (kind === 'sheet') {
          const buffer = await blob.arrayBuffer()
          const XLSX = await import('xlsx')
          const workbook = XLSX.read(buffer, { type: 'array' })
          const names = workbook.SheetNames
          const map: Record<string, SheetGridData> = {}

          for (const sheetName of names) {
            const sheet = workbook.Sheets[sheetName]
            const ref = sheet['!ref']
            if (!ref) {
              map[sheetName] = { rows: [['']], formulas: [['']], colCount: 1 }
              continue
            }
            const range = XLSX.utils.decode_range(ref)
            const totalRows = Math.min(Math.max(range.e.r + 1, 15), 250)
            const totalCols = Math.min(Math.max(range.e.c + 1, 8), 40)
            const rows: string[][] = []
            const formulas: string[][] = []

            for (let r = 0; r < totalRows; r++) {
              const rowVals: string[] = []
              const rowForms: string[] = []
              for (let c = 0; c < totalCols; c++) {
                const addr = XLSX.utils.encode_cell({ r, c })
                const cell = sheet[addr]
                rowVals.push(cell?.w ?? (cell?.v !== undefined ? String(cell.v) : ''))
                rowForms.push(cell?.f ?? '')
              }
              rows.push(rowVals)
              formulas.push(rowForms)
            }
            map[sheetName] = { rows, formulas, colCount: totalCols }
          }

          sheetNames = names
          activeSheet = names[0] ?? ''
          sheetGridMap = map
          selectedCell = { r: 0, c: 0 }
        } else if (kind === 'pptx') {
          const buffer = await blob.arrayBuffer()
          const { default: JSZip } = await import('jszip')
          const zip = await JSZip.loadAsync(buffer)
          const slideFiles = Object.keys(zip.files)
            .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
            .sort((a, b) => {
              const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] ?? '0')
              const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] ?? '0')
              return na - nb
            })

          const parsedSlides: Array<{ index: number; lines: string[] }> = []
          for (let i = 0; i < slideFiles.length; i++) {
            const xml = await zip.files[slideFiles[i]].async('string')
            const docXml = new DOMParser().parseFromString(xml, 'application/xml')
            const paragraphs = Array.from(docXml.getElementsByTagName('a:p'))
            const lines = paragraphs
              .map((para) =>
                Array.from(para.getElementsByTagName('a:t'))
                  .map((t) => t.textContent ?? '')
                  .join('')
                  .trim()
              )
              .filter(Boolean)
            parsedSlides.push({ index: i + 1, lines })
          }
          pptxSlides = parsedSlides
        } else if (kind === 'zip') {
          const buffer = await blob.arrayBuffer()
          const { default: JSZip } = await import('jszip')
          const zip = await JSZip.loadAsync(buffer)
          const dateFmt = new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          })
          const items: ZipEntryItem[] = Object.keys(zip.files)
            .sort((a, b) => a.localeCompare(b, 'id'))
            .map((key) => {
              const entry = zip.files[key]
              const cleanPath = key.replace(/\/$/, '')
              const name = cleanPath.split('/').pop() || cleanPath
              const rawSize = (entry as unknown as { _data?: { uncompressedSize?: number } })._data
                ?.uncompressedSize
              const entryExt = entry.dir
                ? ''
                : name.includes('.')
                  ? (name.split('.').pop() ?? '').toLowerCase()
                  : ''
              return {
                path: key,
                name,
                dir: entry.dir,
                size: entry.dir ? '—' : formatZipBytes(rawSize ?? 0),
                date: entry.date ? dateFmt.format(entry.date) : '',
                ext: entryExt,
                getBlob: () => entry.async('blob'),
                getText: () => entry.async('string')
              }
            })
          zipEntries = items
        }
      } catch (err) {
        if (controller.signal.aborted) return
        errorMsg =
          err instanceof Error
            ? err.message
            : 'File tidak dapat dipratinjau. Silakan unduh untuk membukanya.'
      } finally {
        if (!controller.signal.aborted) loading = false
      }
    })()

    return () => controller.abort()
  })
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape') uiStore.closeFilePreview()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${payload.name}`}
      class="flex h-[82vh] max-h-[90vh] min-h-[420px] w-full max-w-[92vw] flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl xl:max-w-[78rem]"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 items-center justify-between gap-3 border-b border-border px-5 py-3"
      >
        <div class="flex min-w-0 items-center gap-3">
          <span
            class={cn('doc-ft-icon doc-file-card-icon shrink-0', getFileIconClass(payload.name))}
            aria-hidden="true"
          ></span>
          <div class="min-w-0">
            <h2 class="truncate text-sm font-semibold text-fg">{payload.name}</h2>
            <p class="truncate text-[11px] text-fg-subtle">
              {[payload.ext.toUpperCase(), payload.size, payload.date].filter(Boolean).join(' • ')}
            </p>
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <a
            href={payload.url}
            download={payload.name}
            class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-bg px-3 text-xs font-medium text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
          >
            <LucideDownload class="size-3.5" />
            <span class="hidden sm:inline">Unduh</span>
          </a>

          <UIButton
            variant="ghost"
            size="icon"
            ariaLabel="Tutup preview"
            onclick={() => uiStore.closeFilePreview()}
          >
            <LucideX class="size-4" />
          </UIButton>
        </div>
      </div>

      <!-- Preview Body -->
      <div class="relative flex min-h-0 flex-1 flex-col bg-bg">
        {#if loading}
          <div class="flex flex-1 items-center justify-center gap-2 text-sm text-fg-muted">
            <LucideLoaderCircle class="size-4 animate-spin text-accent-strong" />
            <span>Memuat preview {payload.name}...</span>
          </div>
        {:else if errorMsg}
          <div class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <p class="text-sm font-medium text-fg">Preview tidak tersedia</p>
            <p class="max-w-md text-xs text-fg-muted">{errorMsg}</p>
            <a
              href={payload.url}
              download={payload.name}
              class="mt-1 inline-flex h-9 items-center gap-2 rounded-lg bg-accent-strong px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 motion-reduce:transition-none"
            >
              <LucideDownload class="size-3.5" />
              <span>Unduh {payload.name}</span>
            </a>
          </div>
        {:else if previewKind === 'pdf'}
          <iframe
            src={inlineUrl}
            title={payload.name}
            class="h-full w-full flex-1 border-0 bg-white"
          ></iframe>
        {:else if previewKind === 'video'}
          <div class="flex flex-1 items-center justify-center bg-black p-4">
            <video
              src={inlineUrl}
              controls
              preload="metadata"
              class="max-h-full max-w-full rounded-lg"
            >
              <track kind="captions" />
              Browser Anda tidak mendukung pemutar video HTML5.
            </video>
          </div>
        {:else if previewKind === 'audio'}
          <div class="flex flex-1 flex-col items-center justify-center gap-5 p-8">
            <div class="flex size-20 items-center justify-center rounded-2xl bg-accent-soft">
              <span
                class={cn('doc-ft-icon size-12', getFileIconClass(payload.name))}
                aria-hidden="true"
                style="background-size: contain; background-repeat: no-repeat; background-position: center;"
              ></span>
            </div>
            <div class="text-center">
              <p class="text-sm font-semibold text-fg">{payload.name}</p>
              <p class="mt-0.5 text-xs text-fg-subtle">
                {[payload.size, payload.date].filter(Boolean).join(' • ')}
              </p>
            </div>
            <audio
              bind:this={audioEl}
              src={inlineUrl}
              controls
              preload="metadata"
              class="w-full max-w-md"
            >
              Browser Anda tidak mendukung pemutar audio HTML5.
            </audio>
            <UIButton variant="outline" size="sm" onclick={stopAudio}>
              <span>Stop &amp; Ulangi</span>
            </UIButton>
          </div>
        {:else if previewKind === 'sheet'}
          {#if activeGrid}
            <!-- Excel-style Name Box + Formula Bar -->
            <div
              class="flex shrink-0 items-center gap-2 border-b border-border bg-bg-muted/50 px-3 py-1.5 text-xs"
            >
              <div
                class="w-14 shrink-0 rounded border border-border bg-bg px-2 py-1 text-center font-mono text-[11px] font-semibold text-fg"
              >
                {selectedCellRef}
              </div>
              <span class="shrink-0 font-serif text-sm font-semibold text-fg-subtle italic">
                fx
              </span>
              <div
                class="min-w-0 flex-1 truncate rounded border border-border bg-bg px-2.5 py-1 font-mono text-[11px] text-fg"
                title={selectedCellFormula}
              >
                {selectedCellFormula || '\u00A0'}
              </div>
            </div>

            <!-- Excel-style Grid (Sticky Column Letters & Row Numbers) -->
            <UIScrollArea class="min-h-0 flex-1 bg-bg">
              <table class="w-max min-w-full border-collapse text-xs">
                <thead class="sticky top-0 z-20">
                  <tr>
                    <th
                      class="sticky left-0 z-30 h-7 w-11 border-r border-b border-border bg-bg-muted"
                      aria-label="Sudut tabel"
                    ></th>
                    {#each Array.from({ length: activeGrid.colCount }, (_, ci) => ci) as ci (ci)}
                      <th
                        class={cn(
                          'h-7 min-w-28 border-r border-b border-border px-2 text-center font-mono text-[11px] font-semibold transition-colors motion-reduce:transition-none',
                          selectedCell.c === ci
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-bg-muted text-fg-subtle'
                        )}
                      >
                        {colIndexToLetter(ci)}
                      </th>
                    {/each}
                  </tr>
                </thead>
                <tbody>
                  {#each activeGrid.rows as row, ri (ri)}
                    <tr>
                      <th
                        class={cn(
                          'sticky left-0 z-10 h-7 w-11 border-r border-b border-border text-center font-mono text-[11px] font-medium transition-colors motion-reduce:transition-none',
                          selectedCell.r === ri
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'bg-bg-muted/80 text-fg-subtle'
                        )}
                      >
                        {ri + 1}
                      </th>
                      {#each row as cellVal, ci (ci)}
                        <td
                          class={cn(
                            'h-7 min-w-28 border-r border-b border-border/80 px-2.5 py-1 whitespace-nowrap',
                            selectedCell.r === ri &&
                              selectedCell.c === ci &&
                              'relative z-10 bg-emerald-500/8 ring-2 ring-emerald-500 ring-inset',
                            cellVal && !Number.isNaN(Number(cellVal.replace(/,/g, '')))
                              ? 'text-right font-mono tabular-nums text-fg'
                              : 'text-left text-fg'
                          )}
                        >
                          <button
                            type="button"
                            onclick={() => (selectedCell = { r: ri, c: ci })}
                            class="block h-full w-full cursor-cell border-0 bg-transparent p-0 text-inherit focus:outline-none"
                          >
                            {cellVal || '\u00A0'}
                          </button>
                        </td>
                      {/each}
                    </tr>
                  {/each}
                </tbody>
              </table>
            </UIScrollArea>

            <!-- Excel-style Bottom Sheet Tabs Bar -->
            <div
              class="flex shrink-0 items-center gap-1 border-t border-border bg-bg-muted/60 px-3 py-1.5"
            >
              {#each sheetNames as sheetName (sheetName)}
                <button
                  type="button"
                  onclick={() => {
                    activeSheet = sheetName
                    selectedCell = { r: 0, c: 0 }
                  }}
                  class={cn(
                    'cursor-pointer rounded-t-md border-b-2 px-3 py-1 text-xs font-medium transition-colors motion-reduce:transition-none',
                    activeSheet === sheetName
                      ? 'border-emerald-500 bg-bg text-emerald-600 shadow-xs dark:text-emerald-400'
                      : 'border-transparent text-fg-muted hover:bg-bg-muted hover:text-fg'
                  )}
                >
                  {sheetName}
                </button>
              {/each}
            </div>
          {/if}
        {:else if previewKind === 'docx'}
          <UIScrollArea class="min-h-0 flex-1 p-6">
            <article class="doc-prose mx-auto max-w-3xl">
              {@html docxHtml}
            </article>
          </UIScrollArea>
        {:else if previewKind === 'pptx'}
          <UIScrollArea class="min-h-0 flex-1 p-6">
            {#if pptxSlides.length === 0}
              <p class="py-12 text-center text-sm text-fg-muted">
                Tidak ada teks slide yang ditemukan pada file presentasi ini.
              </p>
            {:else}
              <div class="mx-auto max-w-3xl space-y-4">
                {#each pptxSlides as slide (slide.index)}
                  <section class="rounded-xl border border-border bg-bg-muted/35 p-5">
                    <p
                      class="mb-2 font-mono text-[11px] font-semibold text-accent-strong uppercase"
                    >
                      Slide {slide.index}
                    </p>
                    <div class="space-y-1.5">
                      {#each slide.lines as line, li (li)}
                        <p
                          class={cn(
                            li === 0 ? 'text-base font-semibold text-fg' : 'text-sm text-fg-muted'
                          )}
                        >
                          {line}
                        </p>
                      {/each}
                    </div>
                  </section>
                {/each}
              </div>
            {/if}
          </UIScrollArea>
        {:else if previewKind === 'zip'}
          {#if activeZipEntry}
            <div
              class="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-bg-muted/40 px-4 py-2 text-xs"
            >
              <button
                type="button"
                onclick={() => (activeZipEntry = null)}
                class="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-bg px-2.5 py-1 font-medium text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
              >
                <LucideArrowLeft class="size-3.5 shrink-0" />
                <span>Kembali ke daftar isi ZIP</span>
              </button>
              <span class="truncate font-mono text-[11px] text-fg-muted">
                {activeZipEntry.name}
              </span>
            </div>
            <UIScrollArea class="min-h-0 flex-1 bg-code-bg p-5">
              <pre class="font-mono text-xs leading-relaxed text-code-fg"><code class="hljs"
                  >{@html activeZipEntry.html}</code
                ></pre>
            </UIScrollArea>
          {:else}
            <div
              class="flex shrink-0 items-center justify-between border-b border-border bg-bg-muted/40 px-5 py-2 text-xs text-fg-muted"
            >
              <span>Isi arsip ({zipEntries.length} item)</span>
              <span class="text-[11px] text-fg-subtle">
                Klik file teks/kode untuk preview • Klik ikon unduh untuk ekstrak satu file
              </span>
            </div>
            <UIScrollArea class="min-h-0 flex-1 p-4">
              {#if zipEntries.length === 0}
                <p class="py-12 text-center text-sm text-fg-muted">Arsip ZIP ini kosong.</p>
              {:else}
                <div class="divide-y divide-border overflow-hidden rounded-xl border border-border">
                  {#each zipEntries as item (item.path)}
                    <div
                      class="flex items-center justify-between gap-3 bg-bg px-4 py-2.5 transition-colors hover:bg-bg-muted/50 motion-reduce:transition-none"
                    >
                      <button
                        type="button"
                        disabled={item.dir}
                        onclick={() => void previewZipEntry(item)}
                        class="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent p-0 text-left disabled:cursor-default"
                      >
                        <span
                          class={cn(
                            'doc-ft-icon shrink-0',
                            item.dir ? 'is-folder' : getFileIconClass(item.name)
                          )}
                          aria-hidden="true"
                          style="width: 1.35rem; height: 1.35rem; background-size: contain; background-repeat: no-repeat; background-position: center;"
                        ></span>
                        <div class="min-w-0 flex-1">
                          <p class="truncate text-xs font-medium text-fg">{item.path}</p>
                          <p class="text-[11px] text-fg-subtle">
                            {[item.dir ? 'Folder' : item.size, item.date]
                              .filter(Boolean)
                              .join(' • ')}
                          </p>
                        </div>
                      </button>

                      {#if !item.dir}
                        <UIButton
                          variant="ghost"
                          size="icon"
                          class="size-7 shrink-0"
                          title={`Unduh ${item.name}`}
                          ariaLabel={`Unduh ${item.name}`}
                          onclick={() => void downloadZipEntry(item)}
                        >
                          <LucideDownload class="size-3.5" />
                        </UIButton>
                      {/if}
                    </div>
                  {/each}
                </div>
              {/if}
            </UIScrollArea>
          {/if}
        {:else if previewKind === 'text'}
          <UIScrollArea class="min-h-0 flex-1 bg-code-bg p-5">
            <pre class="font-mono text-xs leading-relaxed text-code-fg"><code class="hljs"
                >{@html highlightedCode}</code
              ></pre>
          </UIScrollArea>
        {:else}
          <div class="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <p class="text-sm font-medium text-fg">
              Preview browser belum tersedia untuk format <code>.{payload.ext}</code>
            </p>
            <p class="max-w-md text-xs text-fg-muted">
              Format biner lama (seperti <code>.doc</code> / <code>.ppt</code>) atau arsip belum
              didukung preview langsung di browser. Silakan unduh file untuk membukanya.
            </p>
            <a
              href={payload.url}
              download={payload.name}
              class="mt-1 inline-flex h-9 items-center gap-2 rounded-lg bg-accent-strong px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90 motion-reduce:transition-none"
            >
              <LucideDownload class="size-3.5" />
              <span>Unduh {payload.name}</span>
            </a>
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}
