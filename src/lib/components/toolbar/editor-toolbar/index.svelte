<script lang="ts">
  import { onClickOutside } from 'runed'
  import AlertGroup, { type AlertMenuItem } from '$lib/components/toolbar/alert-group/index.svelte'
  import CodeGroup, { type CodeMenuItem } from '$lib/components/toolbar/code-group/index.svelte'
  import ContentGroup from '$lib/components/toolbar/content-group/index.svelte'
  import HeadingGroup from '$lib/components/toolbar/heading-group/index.svelte'
  import type { ToolbarMenuEntry } from '$lib/components/toolbar/menu-dropdown/index.svelte'
  import TextFormatGroup from '$lib/components/toolbar/text-format-group/index.svelte'
  import ToolsGroup from '$lib/components/toolbar/tools-group/index.svelte'
  import VisualGroup from '$lib/components/toolbar/visual-group/index.svelte'
  import { cn } from '$lib/utils/cn'

  export type ToolbarDropdown = 'content' | 'alert' | 'code' | 'visual' | null

  let {
    collapsed = false,
    showFrontmatterForm = false,
    openDropdown = $bindable<ToolbarDropdown>(null),
    listItems = [],
    layoutItems = [],
    referenceItems = [],
    alertItems = [],
    codeItems = [],
    uploadingImage = false,
    uploadingFile = false,
    importingDocx = false,
    onOpenMeta,
    onInsertPrefix,
    onWrapSelection,
    onOpenDiagram,
    onOpenTable,
    onImageInputChange,
    onFileInputChange,
    onImportInputChange,
    onOpenSearch
  }: {
    collapsed: boolean
    showFrontmatterForm: boolean
    diagramModalOpen?: boolean
    openDropdown: ToolbarDropdown
    listItems: ToolbarMenuEntry[]
    layoutItems: ToolbarMenuEntry[]
    referenceItems: ToolbarMenuEntry[]
    alertItems: AlertMenuItem[]
    codeItems: CodeMenuItem[]
    uploadingImage: boolean
    uploadingFile: boolean
    importingDocx: boolean
    onOpenMeta: () => void
    onInsertPrefix: (prefix: string, placeholder: string) => void
    onWrapSelection: (before: string, after: string, placeholder: string) => void
    onOpenDiagram: () => void
    onOpenTable: () => void
    onImageInputChange: (event: Event) => void
    onFileInputChange: (event: Event) => void
    onImportInputChange: (event: Event) => void
    onOpenSearch: () => void
  } = $props()

  let toolbarEl = $state<HTMLElement>()

  function closeDropdown() {
    openDropdown = null
  }

  function toggleDropdown(name: Exclude<ToolbarDropdown, null>) {
    openDropdown = openDropdown === name ? null : name
  }

  onClickOutside(
    () => toolbarEl,
    () => {
      if (openDropdown) closeDropdown()
    }
  )
</script>

<!-- Collapsible Markdown Toolbar -->
<div
  class={cn(
    'relative z-30 grid transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none',
    collapsed ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr] opacity-100'
  )}
>
  <div class={cn(collapsed ? 'overflow-hidden' : 'overflow-visible')}>
    <div
      bind:this={toolbarEl}
      class="flex flex-wrap items-center gap-1.5 border-b border-border bg-bg-muted/40 px-4 py-1.5"
      aria-label="Toolbar format Markdown"
    >
      <HeadingGroup {showFrontmatterForm} {onOpenMeta} {onInsertPrefix} />

      <div class="mx-0.5 h-4 w-px bg-border"></div>

      <TextFormatGroup {onWrapSelection} />

      <div class="mx-0.5 h-4 w-px bg-border"></div>

      <ContentGroup
        open={openDropdown === 'content'}
        {listItems}
        {layoutItems}
        {referenceItems}
        onToggle={() => toggleDropdown('content')}
        onClose={closeDropdown}
      />

      <AlertGroup
        open={openDropdown === 'alert'}
        items={alertItems}
        onToggle={() => toggleDropdown('alert')}
        onClose={closeDropdown}
      />

      <CodeGroup
        open={openDropdown === 'code'}
        items={codeItems}
        onToggle={() => toggleDropdown('code')}
        onClose={closeDropdown}
      />

      <VisualGroup
        open={openDropdown === 'visual'}
        onToggle={() => toggleDropdown('visual')}
        onClose={closeDropdown}
        {onOpenDiagram}
        {onWrapSelection}
      />

      <div class="mx-0.5 h-4 w-px bg-border"></div>

      <ToolsGroup
        {uploadingImage}
        {uploadingFile}
        {importingDocx}
        {onOpenTable}
        {onImageInputChange}
        {onFileInputChange}
        {onImportInputChange}
        {onOpenSearch}
      />

      <div class="ml-auto flex items-center gap-2">
        <span class="hidden text-[11px] text-fg-subtle lg:inline">
          Ketik <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">/</kbd>
          •
          <kbd class="rounded border border-border bg-bg px-1 py-0.5 font-mono">Ctrl+S</kbd>
          simpan
        </span>
      </div>
    </div>
  </div>
</div>
