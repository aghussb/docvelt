<script lang="ts">
  import LucideChevronRight from '$lib/components/icons/lucide/LucideChevronRight.svelte'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import TreeEditorNode from './TreeEditorNode.svelte'
  import { cn } from '$lib/utils/cn'
  import { getFileIconClass } from '$lib/utils/file-tree'

  export interface FileTreeDraftNode {
    id: string
    name: string
    isFolder: boolean
    open: boolean
    children: FileTreeDraftNode[]
  }

  let {
    node,
    onToggle,
    onRename,
    onAddChild,
    onRemove
  }: {
    node: FileTreeDraftNode
    onToggle: (id: string) => void
    onRename: (id: string, name: string) => void
    onAddChild: (parentId: string, isFolder: boolean) => void
    onRemove: (id: string) => void
  } = $props()

  let editing = $state(false)
  let draftName = $state('')
  let inputEl = $state<HTMLInputElement>()

  function startEdit() {
    draftName = node.name
    editing = true
    queueMicrotask(() => {
      inputEl?.focus()
      inputEl?.select()
    })
  }

  function commitEdit() {
    const cleaned = draftName.trim().replaceAll('/', '')
    if (cleaned) {
      onRename(node.id, cleaned)
    }
    editing = false
  }
</script>

<div>
  <div
    class="group flex items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs transition-colors hover:bg-bg-muted/70"
  >
    {#if node.isFolder}
      <button
        type="button"
        aria-label={node.open ? 'Tutup folder' : 'Buka folder'}
        onclick={() => onToggle(node.id)}
        class="inline-flex size-4 shrink-0 cursor-pointer items-center justify-center text-fg-subtle hover:text-fg"
      >
        <LucideChevronRight
          class={cn('size-3.5 transition-transform duration-150', node.open && 'rotate-90')}
        />
      </button>
      <span class="doc-ft-icon is-folder size-4 shrink-0" aria-hidden="true"></span>
    {:else}
      <span class="inline-block w-4 shrink-0"></span>
      <span
        class={cn('doc-ft-icon size-4 shrink-0', getFileIconClass(node.name))}
        aria-hidden="true"
      ></span>
    {/if}

    {#if editing}
      <input
        bind:this={inputEl}
        type="text"
        bind:value={draftName}
        onblur={commitEdit}
        onkeydown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            commitEdit()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            editing = false
          }
        }}
        class="h-6 min-w-28 flex-1 rounded border border-accent-strong bg-bg px-1.5 font-mono text-xs text-fg focus:outline-none"
      />
    {:else}
      <button
        type="button"
        ondblclick={startEdit}
        onclick={startEdit}
        title="Klik untuk ubah nama"
        class={cn(
          'min-w-0 flex-1 cursor-text truncate text-left',
          node.isFolder ? 'font-semibold text-fg' : 'text-fg-muted'
        )}
      >
        {node.name}{node.isFolder ? '/' : ''}
      </button>
    {/if}

    <div
      class="ml-auto flex shrink-0 items-center gap-0.5 opacity-95 transition-opacity group-hover:opacity-100 sm:opacity-0 sm:group-focus-within:opacity-100"
    >
      {#if node.isFolder}
        <button
          type="button"
          title="Tambah subfolder"
          aria-label={`Tambah subfolder di ${node.name}`}
          onclick={() => onAddChild(node.id, true)}
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-bg hover:text-accent-strong sm:size-6"
        >
          <LucideFolder class="size-3.5" />
        </button>
        <button
          type="button"
          title="Tambah file"
          aria-label={`Tambah file di ${node.name}`}
          onclick={() => onAddChild(node.id, false)}
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-bg hover:text-accent-strong sm:size-6"
        >
          <LucidePlus class="size-3.5" />
        </button>
      {/if}
      <button
        type="button"
        title="Hapus"
        aria-label={`Hapus ${node.name}`}
        onclick={() => onRemove(node.id)}
        class="inline-flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-subtle hover:bg-rose-500/15 hover:text-rose-400 sm:size-6"
      >
        <LucideTrash2 class="size-3.5" />
      </button>
    </div>
  </div>

  {#if node.isFolder && node.open && node.children.length > 0}
    <div class="ml-3.5 border-l border-border/80 pl-2.5">
      {#each node.children as child (child.id)}
        <TreeEditorNode node={child} {onToggle} {onRename} {onAddChild} {onRemove} />
      {/each}
    </div>
  {/if}
</div>
