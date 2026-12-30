<script lang="ts">
  import { tick } from 'svelte'
  import { flip } from 'svelte/animate'
  import { fade } from 'svelte/transition'
  import LucideGripVertical from '$lib/components/icons/lucide/LucideGripVertical.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { themeStore } from '$lib/stores/theme.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'
  import { renderExcalidrawDiagrams, replaceExcalidrawBlock } from '$lib/utils/excalidraw-render'
  import { renderMarkdown } from '$lib/utils/markdown'
  import { renderMermaidDiagrams } from '$lib/utils/mermaid-render'
  import {
    joinMarkdownDocument,
    splitMarkdownDocument,
    type MarkdownBlock
  } from '$lib/utils/markdown-blocks'

  let {
    draft,
    currentFilePath,
    onChange,
    onSave,
    onOpenMeta
  }: {
    draft: string
    currentFilePath?: string
    onChange: (nextDraft: string) => void
    onSave: () => void
    onOpenMeta?: () => void
  } = $props()

  let frontmatter = $state('')
  let blocks = $state<MarkdownBlock[]>([])
  let liveRootEl = $state<HTMLElement | null>(null)
  let editingId = $state<string | null>(null)
  let editingFrontmatter = $state(false)
  let lastSyncedDraft = ''

  // Drag-and-drop state (desktop drag handle)
  let draggingIndex = $state<number | null>(null)
  let dropTarget = $state<{ index: number; position: 'before' | 'after' } | null>(null)
  let recentlyDroppedId = $state<string | null>(null)
  let dropFlashTimer: ReturnType<typeof setTimeout> | null = null

  function reorderBlocks(
    fromIndex: number,
    target: { index: number; position: 'before' | 'after' } | null
  ) {
    if (fromIndex === null || !target) return
    const targetIndex = target.index
    if (fromIndex === targetIndex) return

    const next = [...blocks]
    const [moved] = next.splice(fromIndex, 1)

    let insertIndex = targetIndex
    if (target.position === 'after') insertIndex += 1
    if (fromIndex < insertIndex) insertIndex -= 1
    insertIndex = Math.max(0, Math.min(next.length, insertIndex))

    next.splice(insertIndex, 0, moved)

    // Ensure clean markdown paragraph separation after reordering
    for (let i = 0; i < next.length; i++) {
      next[i] = {
        ...next[i],
        separator: i < next.length - 1 ? '\n\n' : '\n'
      }
    }

    blocks = next
    recentlyDroppedId = moved.id
    if (dropFlashTimer) clearTimeout(dropFlashTimer)
    dropFlashTimer = setTimeout(() => {
      recentlyDroppedId = null
    }, 550)
    emitChange()
  }

  $effect(() => {
    const incoming = draft
    if (incoming === lastSyncedDraft) return
    lastSyncedDraft = incoming
    const parsed = splitMarkdownDocument(incoming)
    frontmatter = parsed.frontmatter
    blocks = parsed.blocks
  })

  function emitChange() {
    const next = joinMarkdownDocument(frontmatter, blocks)
    lastSyncedDraft = next
    onChange(next)
  }

  function updateBlock(id: string, value: string) {
    const idx = blocks.findIndex((b) => b.id === id)
    if (idx === -1) return
    blocks[idx].content = value
    emitChange()
  }

  function updateFrontmatter(value: string) {
    frontmatter = value
    emitChange()
  }

  function addBlockAfter(index: number) {
    const newBlock: MarkdownBlock = {
      id: `blk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: '',
      separator: index < blocks.length - 1 ? '\n\n' : '\n'
    }
    if (index >= 0 && blocks[index] && !blocks[index].separator.includes('\n\n')) {
      blocks[index].separator = '\n\n'
    }
    blocks.splice(index + 1, 0, newBlock)
    editingId = newBlock.id
    emitChange()
  }

  function handleDragStart(event: DragEvent, index: number) {
    draggingIndex = index
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
      event.dataTransfer.setData('text/plain', String(index))
    }
  }

  function handleDragOver(event: DragEvent, index: number) {
    if (draggingIndex === null || draggingIndex === index) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'move'
    const target = event.currentTarget as HTMLElement
    const rect = target.getBoundingClientRect()
    const midpoint = rect.top + rect.height / 2
    const position: 'before' | 'after' = event.clientY < midpoint ? 'before' : 'after'
    dropTarget = { index, position }
  }

  function handleDrop(event: DragEvent, targetIndex: number) {
    event.preventDefault()
    const fromIndex = draggingIndex
    const target = dropTarget ?? { index: targetIndex, position: 'after' }
    draggingIndex = null
    dropTarget = null

    if (fromIndex === null || fromIndex === targetIndex) return
    reorderBlocks(fromIndex, target)
  }

  function handleDragEnd() {
    draggingIndex = null
    dropTarget = null
  }

  function autoResize(node: HTMLTextAreaElement) {
    const resize = () => {
      node.style.height = 'auto'
      node.style.height = `${Math.max(44, node.scrollHeight)}px`
    }
    resize()
    node.focus()
    node.addEventListener('input', resize)
    return () => {
      node.removeEventListener('input', resize)
    }
  }

  function handleBlockKeydown(event: KeyboardEvent) {
    if (
      (event.metaKey || event.ctrlKey) &&
      !event.shiftKey &&
      !event.altKey &&
      event.key.toLowerCase() === 's'
    ) {
      event.preventDefault()
      onSave()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      editingId = null
      editingFrontmatter = false
    }
  }

  // Wait for Svelte DOM flush (`tick()`) so DBML & Mermaid blocks exist on first mount of Live mode
  $effect(() => {
    const container = liveRootEl
    const _draft = draft
    const _count = blocks.length
    const _editing = editingId
    const isDark = themeStore.mode === 'dark'
    if (!container) return

    let cancelled = false
    void tick().then(() => {
      if (cancelled) return
      void renderMermaidDiagrams(container, isDark)
      void renderExcalidrawDiagrams(container, isDark)
    })

    return () => {
      cancelled = true
    }
  })

  // Handle "Buka Canvas Interaktif" (DBML) & "Buka Canvas Excalidraw" click inside Live preview blocks
  function handleLiveContainerClick(event: MouseEvent): boolean {
    const target = event.target as HTMLElement | null
    if (!target) return false

    const excalBtn = target.closest<HTMLButtonElement>('button[data-open-excalidraw]')
    if (excalBtn) {
      event.stopPropagation()
      const excalEl = excalBtn.closest<HTMLElement>('.doc-excalidraw[data-excalidraw]')
      const source = excalEl?.dataset.excalidrawSource ?? ''
      const blockIndex = Number(excalEl?.dataset.excalidrawIndex ?? '0')
      uiStore.openExcalidraw({
        source,
        title: 'Excalidraw Whiteboard',
        blockIndex: Number.isFinite(blockIndex) ? blockIndex : 0,
        onSave: (nextJson) => {
          const updated = replaceExcalidrawBlock(draft, blockIndex, nextJson)
          lastSyncedDraft = updated
          const parsed = splitMarkdownDocument(updated)
          frontmatter = parsed.frontmatter
          blocks = parsed.blocks
          onChange(updated)
        }
      })
      return true
    }

    const dbmlBtn = target.closest<HTMLButtonElement>('button[data-open-dbml-canvas]')
    if (dbmlBtn) {
      event.stopPropagation()
      const dbmlEl = dbmlBtn.closest<HTMLElement>('.doc-dbml[data-dbml]')
      const source = dbmlEl?.dataset.dbmlSource
      if (source) {
        uiStore.openDbmlCanvas({
          source,
          title: 'DBML Interactive Canvas'
        })
      }
      return true
    }
    return false
  }

  function parseMarkdownTableBlock(content: string): {
    headers: string[]
    alignments: Array<'left' | 'center' | 'right'>
    rows: string[][]
  } | null {
    const lines = content
      .trim()
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0)
    if (lines.length < 2) return null

    const splitRow = (line: string): string[] => {
      const stripped = line.replace(/^\|/, '').replace(/\|$/, '')
      return stripped.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, '|').trim())
    }

    const sepCells = splitRow(lines[1])
    const isSep = sepCells.length > 0 && sepCells.every((c) => /^:?-{1,}:?$/.test(c))
    if (!isSep) return null

    const headers = splitRow(lines[0])
    const alignments: Array<'left' | 'center' | 'right'> = sepCells.map((c) => {
      if (c.startsWith(':') && c.endsWith(':')) return 'center'
      if (c.endsWith(':')) return 'right'
      return 'left'
    })
    const rows = lines.slice(2).map(splitRow)
    return { headers, alignments, rows }
  }

  function renderBlockHtml(content: string): string {
    return renderMarkdown(content, { currentFilePath, allowBlobUrls: true }).html
  }
</script>

<UIScrollArea class="h-full bg-bg">
  <div bind:this={liveRootEl} class="mx-auto max-w-[48rem] px-6 pt-8 pb-24 sm:py-8 lg:px-10">
    <!-- Optional Frontmatter Block -->
    {#if frontmatter}
      <div class="mb-6">
        {#if editingFrontmatter}
          <textarea
            value={frontmatter}
            oninput={(e) => updateFrontmatter((e.currentTarget as HTMLTextAreaElement).value)}
            onblur={() => (editingFrontmatter = false)}
            onkeydown={handleBlockKeydown}
            {@attach autoResize}
            aria-label="Edit frontmatter YAML"
            class="w-full resize-none rounded-lg border border-accent-strong bg-bg-muted/60 p-3 font-mono text-xs leading-relaxed text-fg focus:outline-none"
          ></textarea>
        {:else}
          <button
            type="button"
            onclick={() => {
              if (onOpenMeta) {
                onOpenMeta()
                return
              }
              editingId = null
              editingFrontmatter = true
            }}
            class="w-full cursor-pointer rounded-lg border border-dashed border-border bg-bg-muted/40 px-3.5 py-2 text-left transition-colors hover:border-accent-strong/60 hover:bg-bg-muted/70 motion-reduce:transition-none"
          >
            <span class="block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
              Frontmatter (klik untuk edit)
            </span>
            <pre
              class="mt-1 font-mono text-[11px] leading-snug whitespace-pre-wrap text-fg-muted">{frontmatter.trim()}</pre>
          </button>
        {/if}
      </div>
    {/if}

    <!-- 1:1 Rendered Blocks with Drag & Drop (Nuxt UI Editor style) -->
    <div class="space-y-1">
      {#each blocks as block, index (block.id)}
        <div
          animate:flip={{ duration: 240 }}
          role="listitem"
          ondragover={(e) => handleDragOver(e, index)}
          ondrop={(e) => handleDrop(e, index)}
          class={cn(
            'group relative rounded-lg transition-all duration-200 motion-reduce:transition-none',
            draggingIndex === index && 'scale-[0.99] opacity-40',
            recentlyDroppedId === block.id && 'bg-accent-soft/70 ring-1 ring-accent-strong/40'
          )}
        >
          {#if dropTarget?.index === index && dropTarget.position === 'before'}
            <div
              transition:fade={{ duration: 100 }}
              aria-hidden="true"
              class="pointer-events-none absolute -top-1 right-0 left-0 z-10 h-0.5 rounded-full bg-accent-strong"
            ></div>
          {/if}

          {#if editingId === block.id}
            <div class="my-2">
              <textarea
                value={block.content}
                oninput={(e) =>
                  updateBlock(block.id, (e.currentTarget as HTMLTextAreaElement).value)}
                onblur={() => (editingId = null)}
                onkeydown={handleBlockKeydown}
                {@attach autoResize}
                aria-label="Edit blok Markdown"
                class="w-full resize-none rounded-lg border border-accent-strong bg-bg-muted/40 px-3.5 py-2.5 font-mono text-sm leading-relaxed text-fg shadow-xs focus:outline-none"
              ></textarea>
              <p class="mt-1 text-[11px] text-fg-subtle">
                Klik di luar atau
                <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">Esc</kbd>
                untuk kembali ke tampilan 1:1 •
                <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">Ctrl+S</kbd>
                simpan
              </p>
            </div>
          {:else}
            <!-- Drag Handle -->
            <button
              type="button"
              draggable="true"
              title="Seret untuk memindahkan blok"
              aria-label="Seret untuk memindahkan blok"
              ondragstart={(e) => handleDragStart(e, index)}
              ondragend={handleDragEnd}
              class="absolute top-2 -left-7 hidden size-6 cursor-grab items-center justify-center rounded-md text-fg-subtle opacity-0 transition-opacity hover:bg-bg-muted hover:text-fg focus-visible:opacity-100 active:cursor-grabbing group-hover:opacity-100 motion-reduce:transition-none sm:flex"
            >
              <LucideGripVertical class="size-4" />
            </button>

            <div
              role="button"
              tabindex="0"
              title="Klik untuk edit blok ini"
              onclick={(e) => {
                if (handleLiveContainerClick(e)) return
                const target = e.target as HTMLElement | null
                if (target?.closest('.doc-table-wrap, table')) {
                  const parsedTable = parseMarkdownTableBlock(block.content)
                  if (parsedTable) {
                    editingFrontmatter = false
                    editingId = null
                    uiStore.openTableModal({
                      mode: 'edit',
                      initialData: parsedTable,
                      onInsert: (nextMd) => updateBlock(block.id, nextMd.trim())
                    })
                    return
                  }
                }
                editingFrontmatter = false
                editingId = block.id
              }}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  editingFrontmatter = false
                  editingId = block.id
                }
              }}
              class={cn(
                'doc-prose -mx-2 cursor-text rounded-lg border border-transparent px-2 py-1 transition-colors duration-150 hover:border-border hover:bg-bg-muted/35 motion-reduce:transition-none',
                !block.content.trim() && 'min-h-8 text-xs text-fg-subtle'
              )}
            >
              {#if block.content.trim()}
                {@html renderBlockHtml(block.content)}
              {:else}
                <span class="italic">Blok kosong — klik untuk menulis...</span>
              {/if}
            </div>
          {/if}

          {#if dropTarget?.index === index && dropTarget.position === 'after'}
            <div
              transition:fade={{ duration: 100 }}
              aria-hidden="true"
              class="pointer-events-none absolute right-0 -bottom-1 left-0 z-10 h-0.5 rounded-full bg-accent-strong"
            ></div>
          {/if}
        </div>
      {/each}

      {#if blocks.length > 0}
        <button
          type="button"
          onclick={() => addBlockAfter(blocks.length - 1)}
          class="mt-4 w-full cursor-pointer rounded-lg border border-dashed border-border py-2 text-xs text-fg-subtle transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none"
        >
          + Tambah paragraf / blok baru
        </button>
      {/if}

      {#if blocks.length === 0}
        <button
          type="button"
          onclick={() => addBlockAfter(-1)}
          class="w-full cursor-pointer rounded-lg border border-dashed border-border py-8 text-sm text-fg-subtle transition-colors hover:border-accent-strong hover:text-accent-strong motion-reduce:transition-none"
        >
          + Klik untuk mulai menulis dokumen
        </button>
      {/if}
    </div>
  </div>
</UIScrollArea>
