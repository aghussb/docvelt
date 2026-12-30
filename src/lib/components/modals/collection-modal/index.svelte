<script lang="ts">
  import { invalidateAll } from '$app/navigation'
  import { Debounced, onClickOutside } from 'runed'
  import { toast } from 'svelte-sonner'
  import { fade, scale } from 'svelte/transition'
  import { apiCreateCollection, apiDeleteCollection, apiRenameCollection } from '$lib/api/docs'
  import LucideFolder from '$lib/components/icons/lucide/LucideFolder.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { uiStore } from '$lib/stores/ui.svelte'
  import { cn } from '$lib/utils/cn'
  import { slugify } from '$lib/utils/slugify'
  import { validateCreateCollection, validateRenameCollection } from '$lib/validations/docs'

  const payload = $derived(uiStore.collectionModal)

  const PRESET_COLORS = [
    '#f97316',
    '#ef4444',
    '#f43f5e',
    '#ec4899',
    '#a855f7',
    '#8b5cf6',
    '#6366f1',
    '#3b82f6',
    '#0ea5e9',
    '#14b8a6',
    '#10b981'
  ]

  const DEFAULT_LUCIDE = [
    'folder',
    'book-open',
    'file-text',
    'code',
    'terminal',
    'database',
    'layers',
    'rocket',
    'sparkles',
    'shield',
    'wrench',
    'globe',
    'cpu',
    'box',
    'compass',
    'lightbulb',
    'zap',
    'bookmark',
    'clipboard-list',
    'git-branch'
  ]

  const DEFAULT_DEVICON = [
    'svelte',
    'typescript',
    'javascript',
    'vuejs',
    'react',
    'nodejs',
    'python',
    'go',
    'rust',
    'php',
    'docker',
    'postgresql',
    'mongodb',
    'tailwindcss',
    'git',
    'linux',
    'nginx',
    'graphql'
  ]

  let panelRef = $state<HTMLElement>()
  let formEl = $state<HTMLFormElement>()
  let colorInputEl = $state<HTMLInputElement>()
  let title = $state('')
  let folderId = $state('')
  let idTouched = $state(false)
  let description = $state('')
  let icon = $state('')
  let color = $state('')
  let iconCollection = $state<'lucide' | 'devicon'>('lucide')
  let iconQuery = $state('')
  let remoteIcons = $state<string[]>([])
  let loadingIcons = $state(false)
  let pending = $state(false)
  let confirmingDelete = $state(false)
  let errors = $state<Record<string, string>>({})

  const isCustomColorActive = $derived(
    Boolean(color) && !PRESET_COLORS.includes(color.toLowerCase())
  )

  const debouncedQuery = new Debounced(() => iconQuery.trim(), 280)
  const displayedIcons = $derived(
    debouncedQuery.current
      ? remoteIcons
      : iconCollection === 'lucide'
        ? DEFAULT_LUCIDE
        : DEFAULT_DEVICON
  )

  onClickOutside(
    () => panelRef,
    () => {
      if (payload && !pending) close()
    }
  )

  $effect(() => {
    const current = payload
    if (!current) return
    confirmingDelete = false
    iconQuery = ''
    errors = {}
    if (current.mode === 'edit' && current.collection) {
      title = current.collection.title
      folderId = current.collection.id
      description = current.collection.description
      icon = current.collection.icon ?? ''
      color = current.collection.color ?? ''
      idTouched = true
    } else {
      title = ''
      folderId = ''
      description = ''
      icon = ''
      color = ''
      idTouched = false
    }
  })

  $effect(() => {
    if (!payload) return
    const q = debouncedQuery.current
    const col = iconCollection
    if (!q) {
      remoteIcons = []
      loadingIcons = false
      return
    }
    let cancelled = false
    const controller = new AbortController()
    loadingIcons = true

    fetch(
      `https://api.iconify.design/search?query=${encodeURIComponent(q)}&prefixes=${col}&limit=30`,
      { signal: controller.signal }
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { icons?: string[] } | null) => {
        if (cancelled) return
        remoteIcons = (data?.icons ?? [])
          .filter((id) => id.startsWith(`${col}:`))
          .map((id) => id.slice(col.length + 1))
      })
      .catch(() => {
        // Ignore aborted/offline requests
      })
      .finally(() => {
        if (!cancelled) loadingIcons = false
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  })

  function iconUrl(iconFull: string): string {
    const [prefix, name] = iconFull.split(':')
    return `/api/icons/${prefix}/${name}`
  }

  function close() {
    uiStore.closeCollectionModal()
    confirmingDelete = false
    errors = {}
  }

  function handleTitleInput(event: Event) {
    const val = (event.currentTarget as HTMLInputElement).value
    title = val
    if (!idTouched) {
      folderId = slugify(val)
    }
    if (errors.title) errors = { ...errors, title: '' }
  }

  async function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    if (!payload || pending) return

    pending = true
    errors = {}

    try {
      if (payload.mode === 'create') {
        const input = {
          id: folderId.trim(),
          title: title.trim(),
          description: description.trim() || undefined,
          icon: icon.trim(),
          color: color.trim()
        }
        const check = validateCreateCollection(input)
        if (!check.valid) {
          errors = check.errors
          return
        }
        const res = await apiCreateCollection(input)
        if (!res.success) {
          const data = res.data as { errors?: Record<string, string> } | undefined
          errors = data?.errors ?? { form: res.message }
          toast.error(res.message)
          return
        }
        toast.success(`Koleksi "${input.title}" berhasil dibuat`)
      } else if (payload.collection) {
        const input = {
          newId: folderId.trim(),
          title: title.trim(),
          description: description.trim() || undefined,
          icon: icon.trim(),
          color: color.trim()
        }
        const check = validateRenameCollection(input)
        if (!check.valid) {
          errors = check.errors
          return
        }
        const res = await apiRenameCollection(payload.collection.id, input)
        if (!res.success) {
          const data = res.data as { errors?: Record<string, string> } | undefined
          errors = data?.errors ?? { form: res.message }
          toast.error(res.message)
          return
        }
        toast.success(`Koleksi "${input.title}" berhasil diperbarui`)
      }

      close()
      await invalidateAll()
    } catch {
      toast.error('Terjadi kesalahan saat menyimpan koleksi')
    } finally {
      pending = false
    }
  }

  async function handleDelete() {
    if (!payload?.collection || pending) return
    pending = true
    const target = payload.collection
    try {
      const res = await apiDeleteCollection(target.id)
      if (!res.success) {
        toast.error(res.message)
        return
      }
      toast.success(`Koleksi "${target.title}" berhasil dihapus`)
      close()
      await invalidateAll()
    } catch {
      toast.error('Gagal menghapus koleksi')
    } finally {
      pending = false
    }
  }
</script>

<svelte:window
  onkeydown={(e) => {
    if (payload && e.key === 'Escape' && !pending) close()
  }}
/>

{#if payload}
  <div
    transition:fade={{ duration: 150 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-2.5 backdrop-blur-xs sm:p-4"
  >
    <div
      bind:this={panelRef}
      transition:scale={{ duration: 150, start: 0.96 }}
      role="dialog"
      aria-modal="true"
      aria-label={payload.mode === 'create' ? 'Buat koleksi baru' : 'Kelola koleksi'}
      class="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-bg-elevated p-5 shadow-2xl sm:p-6"
    >
      <div class="mb-4 flex shrink-0 items-center justify-between">
        <div>
          <h2 class="text-lg font-semibold text-fg">
            {payload.mode === 'create' ? 'Koleksi Baru' : 'Edit Koleksi'}
          </h2>
          <p class="text-xs text-fg-muted">Subfolder di dalam <code>content/</code>.</p>
        </div>
        <UIButton variant="ghost" size="icon" ariaLabel="Tutup modal" onclick={close}>
          <LucideX class="size-4" />
        </UIButton>
      </div>

      {#if confirmingDelete && payload.collection}
        <div class="space-y-4">
          <p class="text-sm text-fg-muted">
            Yakin ingin menghapus seluruh koleksi <strong>{payload.collection.title}</strong>
            (<code>content/{payload.collection.id}/</code>)? Tindakan ini permanen.
          </p>
          <div class="flex items-center justify-end gap-2">
            <UIButton
              variant="outline"
              size="md"
              disabled={pending}
              onclick={() => (confirmingDelete = false)}
            >
              Batal
            </UIButton>
            <UIButton variant="danger" size="md" disabled={pending} onclick={handleDelete}>
              {#if pending}
                <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
                <span>Menghapus...</span>
              {:else}
                <span>Ya, Hapus</span>
              {/if}
            </UIButton>
          </div>
        </div>
      {:else}
        <UIScrollArea class="min-h-0 flex-1">
          <form
            bind:this={formEl}
            id="collection-form"
            onsubmit={handleSubmit}
            class="space-y-4 pr-1"
          >
            <!-- Live Preview Card Header -->
            <div class="flex items-center gap-3 rounded-xl border border-border bg-bg p-3">
              <div
                class={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-xl transition-colors',
                  !color && 'bg-accent-soft text-accent-strong'
                )}
                style={color
                  ? `background-color: color-mix(in srgb, ${color} 15%, transparent); color: ${color};`
                  : undefined}
              >
                {#if icon.startsWith('lucide:')}
                  <span
                    class="size-5 bg-current"
                    style={`-webkit-mask-image:url('${iconUrl(icon)}');mask-image:url('${iconUrl(icon)}');-webkit-mask-position:center;mask-position:center;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;`}
                    aria-hidden="true"
                  ></span>
                {:else if icon.startsWith('devicon:')}
                  <img
                    src={iconUrl(icon)}
                    alt=""
                    width="20"
                    height="20"
                    class="size-5 object-contain"
                  />
                {:else}
                  <LucideFolder class="size-5" />
                {/if}
              </div>
              <div class="min-w-0 flex-1">
                <div class="flex items-center gap-2">
                  <span class="truncate text-sm font-semibold text-fg">
                    {title.trim() || 'Nama Koleksi'}
                  </span>
                  <span
                    class={cn(
                      'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium',
                      !color && 'border-border bg-bg-muted text-fg-subtle'
                    )}
                    style={color
                      ? `border-color: color-mix(in srgb, ${color} 35%, transparent); background-color: color-mix(in srgb, ${color} 12%, transparent); color: ${color};`
                      : undefined}
                  >
                    {payload.collection?.pageCount ?? 1} hal
                  </span>
                </div>
                <p class="truncate font-mono text-[10px] text-fg-subtle">
                  content/{folderId || 'nama-folder'}/
                </p>
              </div>
            </div>

            <!-- Ikon & Warna Badge -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-medium text-fg">Warna Badge</span>
                {#if color}
                  <button
                    type="button"
                    onclick={() => (color = '')}
                    class="cursor-pointer text-[11px] text-fg-subtle hover:text-fg"
                  >
                    Reset
                  </button>
                {/if}
              </div>
              <div class="grid grid-cols-6 gap-1.5 sm:grid-cols-12">
                {#each PRESET_COLORS as swatch (swatch)}
                  <button
                    type="button"
                    aria-label={`Pilih warna ${swatch}`}
                    onclick={() => (color = swatch)}
                    class={cn(
                      'aspect-square w-full cursor-pointer rounded-lg border transition-transform hover:scale-105',
                      color.toLowerCase() === swatch
                        ? 'ring-2 ring-fg/50 ring-offset-2 ring-offset-bg-elevated'
                        : 'border-transparent'
                    )}
                    style={`background-color: ${swatch};`}
                  ></button>
                {/each}
                <div class="relative">
                  <input
                    bind:this={colorInputEl}
                    type="color"
                    aria-label="Pilih warna kustom"
                    value={color || '#f97316'}
                    oninput={(e) => (color = (e.currentTarget as HTMLInputElement).value)}
                    class="sr-only"
                  />
                  <button
                    type="button"
                    aria-label="Pilih warna kustom"
                    title={isCustomColorActive ? `Warna kustom (${color})` : 'Pilih warna kustom'}
                    onclick={() => colorInputEl?.click()}
                    class={cn(
                      'relative aspect-square w-full cursor-pointer overflow-hidden rounded-lg border transition-transform hover:scale-105',
                      isCustomColorActive
                        ? 'border-transparent ring-2 ring-fg/50 ring-offset-2 ring-offset-bg-elevated'
                        : 'border-border'
                    )}
                    style={isCustomColorActive ? `background-color: ${color};` : undefined}
                  >
                    <span
                      aria-hidden="true"
                      class={cn(
                        'pointer-events-none absolute inset-0 transition-opacity duration-300 ease-out motion-reduce:transition-none',
                        isCustomColorActive ? 'opacity-0' : 'opacity-100'
                      )}
                      style="background: conic-gradient(from 0deg, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ec4899, #ef4444);"
                    ></span>
                  </button>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 pt-1">
                <span class="text-xs font-medium text-fg">
                  Ikon Koleksi
                  {#if icon}
                    <span class="ml-1.5 font-mono text-[10px] font-normal text-fg-subtle">
                      {icon}
                    </span>
                  {/if}
                </span>
                {#if icon}
                  <button
                    type="button"
                    onclick={() => (icon = '')}
                    class="cursor-pointer text-[11px] text-fg-subtle hover:text-fg"
                  >
                    Pakai Folder
                  </button>
                {/if}
              </div>

              <div class="overflow-hidden rounded-xl border border-border bg-bg">
                <div
                  class="flex flex-col gap-2 border-b border-border bg-bg-muted/50 p-2 sm:flex-row sm:items-center"
                >
                  <div class="inline-flex shrink-0 rounded-lg border border-border bg-bg p-0.5">
                    <button
                      type="button"
                      onclick={() => (iconCollection = 'lucide')}
                      class={cn(
                        'cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium',
                        iconCollection === 'lucide'
                          ? 'bg-accent-soft text-accent-strong'
                          : 'text-fg-muted hover:text-fg'
                      )}
                    >
                      UI (lucide)
                    </button>
                    <button
                      type="button"
                      onclick={() => (iconCollection = 'devicon')}
                      class={cn(
                        'cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium',
                        iconCollection === 'devicon'
                          ? 'bg-accent-soft text-accent-strong'
                          : 'text-fg-muted hover:text-fg'
                      )}
                    >
                      Tech (devicon)
                    </button>
                  </div>
                  <div class="relative flex flex-1 items-center">
                    <LucideSearch
                      class="pointer-events-none absolute left-2.5 size-3.5 text-fg-subtle"
                    />
                    <input
                      type="text"
                      bind:value={iconQuery}
                      placeholder={`Cari ikon ${iconCollection}...`}
                      class="h-8 w-full rounded-lg border border-border bg-bg pr-7 pl-8 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
                    />
                    {#if loadingIcons}
                      <LucideLoaderCircle
                        class="absolute right-2.5 size-3.5 animate-spin text-fg-subtle"
                      />
                    {/if}
                  </div>
                </div>
                <UIScrollArea class="max-h-44 p-2">
                  {#if displayedIcons.length === 0 && !loadingIcons}
                    <p class="py-4 text-center text-[11px] text-fg-subtle">Ikon tidak ditemukan</p>
                  {:else}
                    <div class="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
                      {#each displayedIcons as name (name)}
                        <button
                          type="button"
                          title={`${iconCollection}:${name}`}
                          onclick={() =>
                            (icon =
                              icon === `${iconCollection}:${name}`
                                ? ''
                                : `${iconCollection}:${name}`)}
                          class={cn(
                            'flex aspect-square cursor-pointer items-center justify-center rounded-lg border transition-colors',
                            icon === `${iconCollection}:${name}`
                              ? 'border-accent-strong bg-accent-soft text-accent-strong'
                              : 'border-border bg-bg-elevated text-fg-muted hover:border-border-strong hover:text-fg'
                          )}
                        >
                          {#if iconCollection === 'lucide'}
                            <span
                              class="size-4.5 bg-current"
                              style={`-webkit-mask-image:url('/api/icons/lucide/${name}');mask-image:url('/api/icons/lucide/${name}');-webkit-mask-position:center;mask-position:center;-webkit-mask-repeat:no-repeat;mask-repeat:no-repeat;-webkit-mask-size:contain;mask-size:contain;`}
                              aria-hidden="true"
                            ></span>
                          {:else}
                            <img
                              src={`/api/icons/devicon/${name}`}
                              alt=""
                              width="18"
                              height="18"
                              loading="lazy"
                              class="size-4.5 object-contain"
                            />
                          {/if}
                        </button>
                      {/each}
                    </div>
                  {/if}
                </UIScrollArea>
              </div>
            </div>

            <div>
              <label for="col-title" class="mb-1.5 block text-xs font-medium text-fg">
                Judul Koleksi
              </label>
              <input
                id="col-title"
                type="text"
                value={title}
                oninput={handleTitleInput}
                placeholder="Mis. Dokumentasi API"
                class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
              />
              {#if errors.title}
                <p class="mt-1 text-xs text-red-500">{errors.title}</p>
              {/if}
            </div>

            <div>
              <label for="col-id" class="mb-1.5 block text-xs font-medium text-fg">
                Nama Folder (ID)
              </label>
              <input
                id="col-id"
                type="text"
                value={folderId}
                oninput={(e) => {
                  idTouched = true
                  folderId = (e.currentTarget as HTMLInputElement).value.toLowerCase().trim()
                  if (errors.id || errors.newId) errors = { ...errors, id: '', newId: '' }
                }}
                placeholder="Mis. api-docs"
                class="h-10 w-full rounded-lg border border-border bg-bg px-3 font-mono text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
              />
              {#if errors.id || errors.newId}
                <p class="mt-1 text-xs text-red-500">{errors.id || errors.newId}</p>
              {/if}
            </div>

            <div>
              <label for="col-desc" class="mb-1.5 block text-xs font-medium text-fg">
                Deskripsi <span class="text-fg-subtle">(opsional)</span>
              </label>
              <input
                id="col-desc"
                type="text"
                bind:value={description}
                placeholder="Ringkasan singkat koleksi"
                class="h-10 w-full rounded-lg border border-border bg-bg px-3 text-sm text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
              />
              {#if errors.description}
                <p class="mt-1 text-xs text-red-500">{errors.description}</p>
              {/if}
            </div>
          </form>
        </UIScrollArea>

        <div
          class="mt-4 flex shrink-0 items-center justify-between gap-2 border-t border-border pt-3"
        >
          {#if payload.mode === 'edit'}
            <UIButton
              variant="ghost"
              size="sm"
              class="text-red-500 hover:bg-red-500/10 hover:text-red-600"
              disabled={pending}
              onclick={() => (confirmingDelete = true)}
            >
              <LucideTrash2 class="size-3.5" />
              <span>Hapus</span>
            </UIButton>
          {:else}
            <div></div>
          {/if}

          <div class="flex items-center gap-2">
            <UIButton variant="outline" size="md" disabled={pending} onclick={close}>
              Batal
            </UIButton>
            <UIButton
              variant="primary"
              size="md"
              disabled={pending}
              onclick={() => formEl?.requestSubmit()}
            >
              {#if pending}
                <LucideLoaderCircle class="size-4 motion-safe:animate-spin" />
                <span>Menyimpan...</span>
              {:else}
                <span>{payload.mode === 'create' ? 'Buat Koleksi' : 'Simpan'}</span>
              {/if}
            </UIButton>
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}
