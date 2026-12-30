<script lang="ts">
  import { fade, scale } from 'svelte/transition'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import TreeEditorNode, { type FileTreeDraftNode } from './TreeEditorNode.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'

  let {
    open = false,
    initialTitle = 'File Tree',
    initialNodes = null,
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialTitle?: string
    initialNodes?: FileTreeDraftNode[] | null
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  }

  function makeNode(
    name: string,
    isFolder: boolean,
    children: FileTreeDraftNode[] = []
  ): FileTreeDraftNode {
    return { id: uid(), name, isFolder, open: true, children }
  }

  let title = $state('File Tree')
  let nodes = $state<FileTreeDraftNode[]>([
    makeNode('my-project', true, [
      makeNode('src', true, [
        makeNode('lib', true, [
          makeNode('components', true, [makeNode('Header.svelte', false)]),
          makeNode('utils', true, [makeNode('helpers.ts', false)])
        ]),
        makeNode('routes', true, [makeNode('+page.svelte', false)])
      ]),
      makeNode('package.json', false),
      makeNode('README.md', false)
    ])
  ])

  function updateTree(
    list: FileTreeDraftNode[],
    fn: (n: FileTreeDraftNode) => FileTreeDraftNode | null
  ): FileTreeDraftNode[] {
    const out: FileTreeDraftNode[] = []
    for (const item of list) {
      const updated = fn(item)
      if (!updated) continue
      out.push({
        ...updated,
        children: updated.children.length > 0 ? updateTree(updated.children, fn) : []
      })
    }
    return out
  }

  function handleToggle(id: string) {
    nodes = updateTree(nodes, (n) => (n.id === id ? { ...n, open: !n.open } : n))
  }

  function handleRename(id: string, name: string) {
    nodes = updateTree(nodes, (n) => (n.id === id ? { ...n, name } : n))
  }

  function handleAddRoot(isFolder: boolean) {
    nodes = [...nodes, makeNode(isFolder ? 'folder-baru' : 'file.ts', isFolder)]
  }

  function handleAddChild(parentId: string, isFolder: boolean) {
    const newChild = makeNode(isFolder ? 'folder-baru' : 'file.ts', isFolder)
    nodes = updateTree(nodes, (n) =>
      n.id === parentId ? { ...n, open: true, children: [...n.children, newChild] } : n
    )
  }

  function handleRemove(id: string) {
    nodes = updateTree(nodes, (n) => (n.id === id ? null : n))
  }

  function serializeRoot(list: FileTreeDraftNode[]): string {
    const lines: string[] = []
    list.forEach((node) => {
      lines.push(`${node.name}${node.isFolder ? '/' : ''}`)
      if (node.isFolder && node.children.length > 0) {
        const writeChildren = (children: FileTreeDraftNode[], indent: string) => {
          children.forEach((child, idx) => {
            const isLast = idx === children.length - 1
            const branch = isLast ? '└── ' : '├── '
            lines.push(`${indent}${branch}${child.name}${child.isFolder ? '/' : ''}`)
            if (child.isFolder && child.children.length > 0) {
              writeChildren(child.children, `${indent}${isLast ? '    ' : '│   '}`)
            }
          })
        }
        writeChildren(node.children, '')
      }
    })
    return lines.join('\n')
  }

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      title = initialTitle || 'File Tree'
      if (initialNodes && initialNodes.length > 0) {
        nodes = initialNodes
      }
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  function handleInsert() {
    const body = serializeRoot(nodes)
    if (!body) return
    const label = title.trim() ? ` [${title.trim()}]` : ''
    const snippet = isEditing
      ? `\`\`\`tree${label}\n${body}\n\`\`\``
      : `\n\`\`\`tree${label}\n${body}\n\`\`\`\n`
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
    aria-label="Buat Struktur File Tree"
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
      class="flex h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-border-strong bg-bg-elevated p-3.5 shadow-2xl sm:h-[82dvh] sm:w-[95vw] sm:p-5"
    >
      <!-- Header -->
      <div class="mb-3 flex shrink-0 items-center justify-between sm:mb-4">
        <div class="flex items-center gap-2.5">
          <span
            class="inline-flex size-9 items-center justify-center rounded-lg bg-accent-soft text-accent-strong"
          >
            <LucideFolder class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Struktur File (File Tree)' : 'Buat Struktur File (File Tree)'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Klik nama untuk mengubah, atau gunakan tombol di tiap baris — hasil otomatis jadi
              ASCII tree
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal file tree"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- Label Header -->
      <div class="mb-3 flex shrink-0 flex-wrap items-end justify-between gap-2.5">
        <label class="block flex-1 sm:max-w-xs">
          <span
            class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
          >
            Label Header (opsional)
          </span>
          <input
            type="text"
            bind:value={title}
            placeholder="contoh: File Tree"
            class="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
          />
        </label>

        <div class="flex items-center gap-2">
          <UIButton variant="outline" size="sm" onclick={() => handleAddRoot(true)}>
            <LucideFolder class="size-3.5 text-accent-strong" />
            <span>+ Folder</span>
          </UIButton>
          <UIButton variant="outline" size="sm" onclick={() => handleAddRoot(false)}>
            <LucidePlus class="size-3.5 text-accent-strong" />
            <span>+ File</span>
          </UIButton>
        </div>
      </div>

      <!-- Direct Interactive Tree Card (1:1 Preview look) -->
      <div
        class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-bg"
      >
        <div
          class="flex shrink-0 items-center justify-between border-b border-border bg-bg-muted/60 px-3.5 py-2"
        >
          <span class="font-mono text-xs font-semibold text-fg-subtle">
            {title.trim() || 'File Tree'}
          </span>
          <span class="text-[10px] text-fg-subtle">Klik nama item untuk rename</span>
        </div>

        <UIScrollArea class="min-h-0 flex-1 p-3">
          {#if nodes.length === 0}
            <div class="flex h-40 flex-col items-center justify-center gap-2 text-center">
              <p class="text-xs text-fg-subtle">Belum ada folder atau file.</p>
              <button
                type="button"
                onclick={() => handleAddRoot(true)}
                class="cursor-pointer text-xs font-semibold text-accent-strong hover:underline"
              >
                + Tambah folder pertama
              </button>
            </div>
          {:else}
            <div class="space-y-0.5">
              {#each nodes as node (node.id)}
                <TreeEditorNode
                  {node}
                  onToggle={handleToggle}
                  onRename={handleRename}
                  onAddChild={handleAddChild}
                  onRemove={handleRemove}
                />
              {/each}
            </div>
          {/if}
        </UIScrollArea>
      </div>

      <!-- Footer -->
      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" disabled={nodes.length === 0} onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan File Tree'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
