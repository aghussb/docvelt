<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideGitBranch from '$lib/components/icons/lucide/LucideGitBranch.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'

  interface DiffLine {
    kind: 'add' | 'del' | 'same'
    text: string
  }

  let {
    open = false,
    initialTitle = 'config.ts',
    initialBefore = 'const port = 3000\nconst host = "localhost"',
    initialAfter = 'const port = 3479\nconst host = "localhost"',
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialTitle?: string
    initialBefore?: string
    initialAfter?: string
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let title = $state('config.ts')
  let beforeCode = $state('')
  let afterCode = $state('')

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      title = initialTitle || 'Diff'
      beforeCode = initialBefore
      afterCode = initialAfter
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  function computeLineDiff(beforeText: string, afterText: string): DiffLine[] {
    const a = beforeText.replace(/\r\n/g, '\n').split('\n')
    const b = afterText.replace(/\r\n/g, '\n').split('\n')
    const m = a.length
    const n = b.length

    // Simple LCS DP for clean minimal diffs (safe for typical doc snippets)
    const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0))
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1
        else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1])
      }
    }

    const out: DiffLine[] = []
    let i = 0
    let j = 0
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        out.push({ kind: 'same', text: a[i] })
        i++
        j++
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        out.push({ kind: 'del', text: a[i] })
        i++
      } else {
        out.push({ kind: 'add', text: b[j] })
        j++
      }
    }
    while (i < m) out.push({ kind: 'del', text: a[i++] })
    while (j < n) out.push({ kind: 'add', text: b[j++] })
    return out
  }

  const diffLines = $derived(computeLineDiff(beforeCode, afterCode))
  const addCount = $derived(diffLines.filter((l) => l.kind === 'add').length)
  const delCount = $derived(diffLines.filter((l) => l.kind === 'del').length)

  function handleInsert() {
    const body = diffLines
      .map((l) => {
        if (l.kind === 'add') return `+ ${l.text}`
        if (l.kind === 'del') return `- ${l.text}`
        return `  ${l.text}`
      })
      .join('\n')
    const safeTitle = title.trim().replaceAll('"', "'") || 'Diff'
    const snippet = isEditing
      ? `::diff{title="${safeTitle}"}\n${body}\n::`
      : `\n::diff{title="${safeTitle}"}\n${body}\n::\n`
    onInsert(snippet)
    onClose()
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (open && e.key === 'Escape') {
      e.preventDefault()
      onClose()
    }
  }}
/>

{#if open}
  <div
    transition:fade={{ duration: 140 }}
    role="dialog"
    aria-modal="true"
    aria-label="Perbandingan Kode (Diff)"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-2.5 backdrop-blur-xs sm:p-5"
    onclick={(e) => {
      if (e.target === e.currentTarget) onClose()
    }}
    onkeydown={(e) => {
      if (e.key === 'Escape') onClose()
    }}
  >
    <div
      transition:scale={{ duration: 150, start: 0.96 }}
      class="flex h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-3.5 shadow-2xl sm:h-[86dvh] sm:w-[95vw] sm:p-5"
    >
      <!-- Header -->
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideGitBranch class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Perbandingan Kode (Diff)' : 'Buat Perbandingan Kode (Diff)'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Isi kode sebelum dan sesudah — perubahan <code>+</code> / <code>-</code> dihitung otomatis
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal diff"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- Title -->
      <div class="mb-3 shrink-0">
        <span class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase">
          Judul / Nama File
        </span>
        <div class="flex items-center gap-2">
          <input
            type="text"
            bind:value={title}
            aria-label="Judul atau nama file"
            placeholder="contoh: src/config.ts"
            class="h-9 min-w-0 flex-1 rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg focus:border-accent-strong focus:outline-none sm:max-w-sm"
          />
          <div class="ml-auto flex shrink-0 items-center gap-1.5 font-mono text-xs tabular-nums">
            <span
              class="inline-flex h-9 items-center rounded-lg border border-emerald-500/25 bg-emerald-500/12 px-2.5 font-semibold text-emerald-500"
            >
              +{addCount}
            </span>
            <span
              class="inline-flex h-9 items-center rounded-lg border border-rose-500/25 bg-rose-500/12 px-2.5 font-semibold text-rose-500"
            >
              -{delCount}
            </span>
          </div>
        </div>
      </div>

      <!-- Side-by-side Before / After Editors -->
      <div class="mb-3 grid min-h-0 flex-1 grid-cols-1 gap-3 md:grid-cols-2">
        <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-bg">
          <div
            class="shrink-0 border-b border-border bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-400"
          >
            Sebelum (Before)
          </div>
          <UIScrollArea class="min-h-0 flex-1">
            <textarea
              bind:value={beforeCode}
              spellcheck="false"
              aria-label="Kode sebelum perubahan"
              class="min-h-full w-full resize-none overflow-hidden bg-transparent p-3 font-mono text-xs leading-relaxed text-fg [field-sizing:content] focus:outline-none"
            ></textarea>
          </UIScrollArea>
        </div>

        <div class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-bg">
          <div
            class="shrink-0 border-b border-border bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-400"
          >
            Sesudah (After)
          </div>
          <UIScrollArea class="min-h-0 flex-1">
            <textarea
              bind:value={afterCode}
              spellcheck="false"
              aria-label="Kode sesudah perubahan"
              class="min-h-full w-full resize-none overflow-hidden bg-transparent p-3 font-mono text-xs leading-relaxed text-fg [field-sizing:content] focus:outline-none"
            ></textarea>
          </UIScrollArea>
        </div>
      </div>

      <!-- Live 1:1 Diff Preview -->
      <div
        class="flex max-h-36 min-h-24 shrink-0 flex-col overflow-hidden rounded-xl border border-border bg-bg sm:max-h-48 sm:min-h-28"
      >
        <div
          class="shrink-0 border-b border-border bg-bg-muted/60 px-3 py-1.5 font-mono text-[11px] font-medium text-fg-subtle"
        >
          Pratinjau — {title.trim() || 'Diff'}
        </div>
        <UIScrollArea class="min-h-0 flex-1">
          <div class="py-1 font-mono text-xs">
            {#each diffLines as line, idx (idx)}
              <div
                class={cn(
                  'flex items-start gap-2.5 px-3 py-0.5 whitespace-pre',
                  line.kind === 'add' && 'bg-emerald-500/12 text-emerald-400',
                  line.kind === 'del' && 'bg-rose-500/12 text-rose-400',
                  line.kind === 'same' && 'text-fg-muted'
                )}
              >
                <span class="w-3 shrink-0 font-bold select-none">
                  {line.kind === 'add' ? '+' : line.kind === 'del' ? '-' : ' '}
                </span>
                <span>{line.text}</span>
              </div>
            {/each}
          </div>
        </UIScrollArea>
      </div>

      <!-- Footer -->
      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Diff'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
