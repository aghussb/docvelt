<script lang="ts">
  import LucideImage from '$lib/components/icons/lucide/LucideImage.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucidePaperclip from '$lib/components/icons/lucide/LucidePaperclip.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTable from '$lib/components/icons/lucide/LucideTable.svelte'
  import LucideUploadCloud from '$lib/components/icons/lucide/LucideUploadCloud.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'

  let {
    uploadingImage = false,
    uploadingFile = false,
    importingDocx = false,
    onOpenTable,
    onImageInputChange,
    onFileInputChange,
    onImportInputChange,
    onOpenSearch
  }: {
    uploadingImage: boolean
    uploadingFile: boolean
    importingDocx: boolean
    onOpenTable: () => void
    onImageInputChange: (event: Event) => void
    onFileInputChange: (event: Event) => void
    onImportInputChange: (event: Event) => void
    onOpenSearch: () => void
  } = $props()

  let imageInputEl = $state<HTMLInputElement>()
  let fileInputEl = $state<HTMLInputElement>()
  let docxInputEl = $state<HTMLInputElement>()
</script>

<UITooltip text="Pembuat Tabel (Modal)">
  <UIButton
    variant="ghost"
    size="icon"
    class="size-7"
    ariaLabel="Pembuat Tabel"
    onclick={onOpenTable}
  >
    <LucideTable class="size-4" />
  </UIButton>
</UITooltip>

<input
  bind:this={imageInputEl}
  type="file"
  accept="image/png,image/jpeg,image/webp,image/gif"
  class="hidden"
  onchange={onImageInputChange}
/>
<UITooltip text="Unggah Gambar (atau Ctrl+V)">
  <UIButton
    variant="ghost"
    size="icon"
    class="size-7"
    disabled={uploadingImage}
    ariaLabel="Unggah gambar"
    onclick={() => imageInputEl?.click()}
  >
    {#if uploadingImage}
      <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
    {:else}
      <LucideImage class="size-4" />
    {/if}
  </UIButton>
</UITooltip>

<input
  bind:this={fileInputEl}
  type="file"
  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.json,.xml,.md,.zip,.rar,.7z,.tar,.gz,.sql,.yaml,.yml,.mp3,.wav,.mp4,.webm"
  class="hidden"
  onchange={onFileInputChange}
/>
<UITooltip text="Unggah File (PDF, Office, ZIP, dll)" align="end">
  <UIButton
    variant="ghost"
    size="icon"
    class="size-7"
    disabled={uploadingFile}
    ariaLabel="Unggah file lampiran"
    onclick={() => fileInputEl?.click()}
  >
    {#if uploadingFile}
      <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
    {:else}
      <LucidePaperclip class="size-4" />
    {/if}
  </UIButton>
</UITooltip>

<input
  bind:this={docxInputEl}
  type="file"
  accept=".docx,.pdf,.xlsx,.xls,.csv,.html,.htm,.md,.txt,.json"
  class="hidden"
  onchange={onImportInputChange}
/>
<UITooltip text="Import Dokumen (DOCX, PDF, XLSX, CSV, HTML, MD, TXT, JSON)" align="end">
  <UIButton
    variant="ghost"
    size="icon"
    class="size-7"
    disabled={importingDocx}
    ariaLabel="Import file ke Markdown"
    onclick={() => docxInputEl?.click()}
  >
    {#if importingDocx}
      <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
    {:else}
      <LucideUploadCloud class="size-4" />
    {/if}
  </UIButton>
</UITooltip>

<UITooltip text="Cari & Ganti (Ctrl+F / Ctrl+H)" align="end">
  <UIButton
    variant="ghost"
    size="icon"
    class="size-7"
    ariaLabel="Cari dan ganti teks"
    onclick={onOpenSearch}
  >
    <LucideSearch class="size-4" />
  </UIButton>
</UITooltip>
