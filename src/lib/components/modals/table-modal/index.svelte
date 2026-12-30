<script lang="ts">
  import { onClickOutside } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideTable from '$lib/components/icons/lucide/LucideTable.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'
  import { renderMarkdown } from '$lib/utils/markdown'

  type Align = 'left' | 'center' | 'right'

  const payload = $derived(uiStore.tableModal)

  let panelRef = $state<HTMLElement>()
  let colCount = $state(3)
  let rowCount = $state(3)
  let headers = $state<string[]>(['Kolom 1', 'Kolom 2', 'Kolom 3'])
  let alignments = $state<Align[]>(['left', 'left', 'left'])
  let rows = $state<string[][]>([
    ['Data 1A', 'Data 1B', 'Data 1C'],
    ['Data 2A', 'Data 2B', 'Data 2C']
  ])

  const isEditMode = $derived(payload?.mode === 'edit')

  $effect(() => {
    const p = payload
    if (!p) return
    if (p.initialData && p.initialData.headers.length > 0) {
      const nextHeaders = [...p.initialData.headers]
      const c = nextHeaders.length
      const nextAligns = Array.from(
        { length: c },
        (_, ci) => p.initialData?.alignments[ci] ?? 'left'
      )
      const nextRows =
        p.initialData.rows.length > 0
          ? p.initialData.rows.map((r) => Array.from({ length: c }, (_, ci) => r[ci] ?? ''))
          : [Array.from({ length: c }, () => '')]
      headers = nextHeaders
      alignments = nextAligns
      rows = nextRows
      colCount = c
      rowCount = nextRows.length + 1
    } else {
      colCount = 3
      rowCount = 3
      headers = ['Kolom 1', 'Kolom 2', 'Kolom 3']
      alignments = ['left', 'left', 'left']
      rows = [
        ['Data 1A', 'Data 1B', 'Data 1C'],
        ['Data 2A', 'Data 2B', 'Data 2C']
      ]
    }
  })

  onClickOutside(
    () => panelRef,
    () => {
      if (payload) uiStore.closeTableModal()
    }
  )

  function syncDimensions(nextCols: number, nextRows: number) {
    const c = Math.max(1, Math.min(8, nextCols))
    const r = Math.max(2, Math.min(12, nextRows))
    colCount = c
    rowCount = r

    const bodyRows = r - 1
    headers = Array.from({ length: c }, (_, ci) => headers[ci] ?? `Kolom ${ci + 1}`)
    alignments = Array.from({ length: c }, (_, ci) => alignments[ci] ?? 'left')
    rows = Array.from({ length: bodyRows }, (_, ri) =>
      Array.from({ length: c }, (_, ci) => rows[ri]?.[ci] ?? '')
    )
  }

  function cycleAlign(ci: number) {
    const order: Align[] = ['left', 'center', 'right']
    const next = order[(order.indexOf(alignments[ci] ?? 'left') + 1) % order.length]
    alignments[ci] = next
  }

  function escapeCell(value: string): string {
    return value.replace(/\|/g, '\\|').replace(/\n/g, ' ')
  }

  function alignSeparator(align: Align): string {
    if (align === 'center') return ':---:'
    if (align === 'right') return '---:'
    return '---'
  }

  const generatedMarkdown = $derived.by(() => {
    const headerLine = `| ${headers.map((h) => escapeCell(h || ' ')).join(' | ')} |`
    const sepLine = `| ${alignments.map(alignSeparator).join(' | ')} |`
    const bodyLines = rows.map(
      (row) => `| ${row.map((cell) => escapeCell(cell || ' ')).join(' | ')} |`
    )
    return [headerLine, sepLine, ...bodyLines].join('\n')
  })

  const renderedPreviewHtml = $derived(renderMarkdown(generatedMarkdown).html)

  function handleGenerate() {
    if (!payload) return
    payload.onInsert(`\n${generatedMarkdown}\n`)
    uiStore.closeTableModal()
  }

  function alignLabel(align: Align): string {
    if (align === 'center') return 'Tengah'
    if (align === 'right') return 'Kanan'
    return 'Kiri'
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape') uiStore.closeTableModal()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-2.5 backdrop-blur-xs sm:p-4"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label={isEditMode ? 'Edit Tabel Markdown' : 'Pembuat Tabel Markdown'}
      class="flex h-[92dvh] max-h-[92dvh] min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated shadow-2xl sm:h-[78vh] sm:max-h-[88vh] sm:min-h-[560px] sm:max-w-[94vw] xl:max-w-[88rem]"
    >
      <!-- Header -->
      <div
        class="flex shrink-0 items-center justify-between border-b border-border px-3.5 py-2.5 sm:px-5 sm:py-3.5"
      >
        <div class="flex items-center gap-2.5">
          <div
            class="flex size-8 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideTable class="size-4" />
          </div>
          <div>
            <h2 class="text-sm font-semibold text-fg">
              {isEditMode ? 'Edit Tabel Markdown' : 'Pembuat Tabel Markdown'}
            </h2>
            <p class="text-[11px] text-fg-muted">
              Isi tabel di sebelah kiri, lihat hasil Markdown di sebelah kanan.
            </p>
          </div>
        </div>

        <UIButton
          variant="ghost"
          size="icon"
          ariaLabel="Tutup pembuat tabel"
          onclick={() => uiStore.closeTableModal()}
        >
          <LucideX class="size-4" />
        </UIButton>
      </div>

      <!-- Controls -->
      <div
        class="flex shrink-0 flex-wrap items-center justify-between gap-2.5 border-b border-border bg-bg-muted/40 px-3.5 py-2 text-xs sm:gap-3 sm:px-5 sm:py-2.5"
      >
        <div class="flex flex-wrap items-center gap-4">
          <label class="flex items-center gap-2 font-medium text-fg">
            <span>Kolom</span>
            <input
              type="number"
              min="1"
              max="8"
              value={colCount}
              oninput={(e) =>
                syncDimensions(Number((e.currentTarget as HTMLInputElement).value), rowCount)}
              class="h-7 w-16 rounded-md border border-border bg-bg px-2 text-center font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>

          <label class="flex items-center gap-2 font-medium text-fg">
            <span>Baris (termasuk header)</span>
            <input
              type="number"
              min="2"
              max="12"
              value={rowCount}
              oninput={(e) =>
                syncDimensions(colCount, Number((e.currentTarget as HTMLInputElement).value))}
              class="h-7 w-16 rounded-md border border-border bg-bg px-2 text-center font-mono text-xs text-fg focus:border-accent-strong focus:outline-none"
            />
          </label>
        </div>

        <div class="flex items-center gap-1.5">
          <UIButton
            variant="outline"
            size="sm"
            class="h-7 px-2 text-[11px]"
            onclick={() => syncDimensions(colCount + 1, rowCount)}
            disabled={colCount >= 8}
          >
            <LucidePlus class="size-3" />
            <span>Kolom</span>
          </UIButton>
          <UIButton
            variant="outline"
            size="sm"
            class="h-7 px-2 text-[11px]"
            onclick={() => syncDimensions(colCount, rowCount + 1)}
            disabled={rowCount >= 12}
          >
            <LucidePlus class="size-3" />
            <span>Baris</span>
          </UIButton>
        </div>
      </div>

      <!-- Fixed-height 2-column Split Body (Left: Editable Grid, Right: Preview) -->
      <div
        class="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,0.85fr)] overflow-hidden lg:grid-cols-2 lg:grid-rows-none"
      >
        <!-- Left Pane: Editable Table Grid -->
        <div class="flex min-h-0 min-w-0 flex-col border-b border-border lg:border-r lg:border-b-0">
          <div class="shrink-0 border-b border-border/70 bg-bg-muted/25 px-4 py-1.5">
            <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
              Editor Tabel
            </span>
          </div>
          <UIScrollArea class="min-h-0 flex-1 p-4">
            <table
              class="w-full min-w-[360px] border-collapse overflow-hidden rounded-lg border border-border"
            >
              <thead>
                <tr class="bg-bg-muted">
                  {#each headers as _h, ci (ci)}
                    <th class="border-r border-b border-border p-1.5 last:border-r-0">
                      <div class="mb-1 flex items-center justify-between gap-1 px-1">
                        <span class="font-mono text-[10px] text-fg-subtle">H{ci + 1}</span>
                        <button
                          type="button"
                          onclick={() => cycleAlign(ci)}
                          title="Ubah perataan kolom"
                          class="cursor-pointer rounded border border-border bg-bg px-1.5 py-0 font-mono text-[9px] font-medium text-fg-muted transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none"
                        >
                          {alignLabel(alignments[ci])}
                        </button>
                      </div>
                      <input
                        type="text"
                        bind:value={headers[ci]}
                        placeholder={`Kolom ${ci + 1}`}
                        class={cn(
                          'h-8 w-full min-w-20 rounded-md border border-border bg-bg px-2 text-xs font-semibold text-fg focus:border-accent-strong focus:outline-none',
                          alignments[ci] === 'center' && 'text-center',
                          alignments[ci] === 'right' && 'text-right'
                        )}
                      />
                    </th>
                  {/each}
                </tr>
              </thead>
              <tbody>
                {#each rows as _row, ri (ri)}
                  <tr class="border-b border-border last:border-b-0">
                    {#each headers as _h, ci (ci)}
                      <td class="border-r border-border p-1.5 last:border-r-0">
                        <input
                          type="text"
                          bind:value={rows[ri][ci]}
                          placeholder="..."
                          class={cn(
                            'h-8 w-full min-w-20 rounded-md border border-transparent bg-bg-muted/35 px-2 text-xs text-fg transition-colors focus:border-accent-strong focus:bg-bg focus:outline-none motion-reduce:transition-none',
                            alignments[ci] === 'center' && 'text-center',
                            alignments[ci] === 'right' && 'text-right'
                          )}
                        />
                      </td>
                    {/each}
                  </tr>
                {/each}
              </tbody>
            </table>
          </UIScrollArea>
        </div>

        <!-- Right Pane: Rendered Preview + Raw Markdown -->
        <div class="flex min-h-0 min-w-0 flex-col bg-bg">
          <div class="shrink-0 border-b border-border/70 bg-bg-muted/25 px-4 py-1.5">
            <span class="text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
              Preview Tabel &amp; Output Markdown
            </span>
          </div>
          <UIScrollArea class="min-h-0 flex-1 p-4">
            <div class="space-y-4">
              <!-- 1:1 Rendered Markdown Table Preview -->
              <div class="doc-prose">
                {@html renderedPreviewHtml}
              </div>

              <!-- Raw Generated Markdown -->
              <div>
                <p class="mb-1.5 text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
                  Output Markdown
                </p>
                <pre
                  class="rounded-xl border border-border bg-code-bg p-3.5 font-mono text-[11px] leading-relaxed whitespace-pre-wrap text-code-fg">{generatedMarkdown}</pre>
              </div>
            </div>
          </UIScrollArea>
        </div>
      </div>

      <!-- Footer -->
      <div
        class="flex shrink-0 items-center justify-end gap-2 border-t border-border bg-bg-muted/30 px-5 py-3"
      >
        <UIButton variant="outline" size="sm" onclick={() => uiStore.closeTableModal()}>
          Batal
        </UIButton>
        <UIButton variant="primary" size="sm" onclick={handleGenerate}>
          <LucideTable class="size-3.5" />
          <span>{isEditMode ? 'Simpan Tabel' : 'Generate Markdown'}</span>
        </UIButton>
      </div>
    </div>
  </div>
{/if}
