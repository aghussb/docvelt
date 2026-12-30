<script lang="ts">
  import { Debounced } from 'runed'
  import { fade, scale } from 'svelte/transition'
  import LucideColumns2 from '$lib/components/icons/lucide/LucideColumns2.svelte'
  import LucideLoaderCircle from '$lib/components/icons/lucide/LucideLoaderCircle.svelte'
  import LucidePlus from '$lib/components/icons/lucide/LucidePlus.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTrash2 from '$lib/components/icons/lucide/LucideTrash2.svelte'
  import LucideX from '$lib/components/icons/lucide/LucideX.svelte'
  import UIButton from '$lib/components/ui/UIButton.svelte'
  import UIScrollArea from '$lib/components/ui/UIScrollArea.svelte'
  import { cn } from '$lib/utils/cn'
  import { attachHorizontalDragScroll } from '$lib/utils/drag-scroll'

  export interface TabDraftItem {
    id: string
    label: string
    icon: string
    content: string
  }

  type IconCollection = 'lucide' | 'devicon'

  const DEFAULT_ICONS: Record<IconCollection, string[]> = {
    lucide: [
      'book-open',
      'file-text',
      'settings',
      'terminal',
      'code',
      'layers',
      'lightbulb',
      'info',
      'alert-triangle',
      'check-circle-2',
      'rocket',
      'sparkles',
      'database',
      'globe',
      'shield',
      'zap',
      'folder',
      'download',
      'upload',
      'wrench',
      'cpu',
      'compass',
      'star',
      'bookmark'
    ],
    devicon: [
      'typescript',
      'javascript',
      'svelte',
      'vuejs',
      'react',
      'nextjs',
      'nuxtjs',
      'nodejs',
      'docker',
      'linux',
      'python',
      'php',
      'laravel',
      'go',
      'rust',
      'postgresql',
      'mysql',
      'redis',
      'git',
      'github',
      'tailwindcss',
      'html5',
      'css3',
      'bash'
    ]
  }

  function uid(): string {
    return `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
  }

  function makeTab(label: string, icon = '', content = ''): TabDraftItem {
    return { id: uid(), label, icon, content }
  }

  let {
    open = false,
    initialTabs = null,
    isEditing = false,
    onInsert,
    onClose
  }: {
    open: boolean
    initialTabs?: Array<{ label: string; icon?: string; content: string }> | null
    isEditing?: boolean
    onInsert: (snippet: string) => void
    onClose: () => void
  } = $props()

  let tabs = $state<TabDraftItem[]>([
    makeTab('Ringkasan', 'lucide:book-open', 'Konten tab pertama.'),
    makeTab('Contoh', 'lucide:code', 'Konten tab kedua.')
  ])
  let activeId = $state('')
  let iconCollection = $state<IconCollection>('lucide')
  let iconQuery = $state('')
  const debouncedIconQuery = new Debounced(() => iconQuery, 260)
  let remoteIcons = $state<string[]>([])
  let loadingIcons = $state(false)

  const activeTab = $derived(tabs.find((t) => t.id === activeId) ?? tabs[0])
  const displayedIcons = $derived(iconQuery.trim() ? remoteIcons : DEFAULT_ICONS[iconCollection])

  let wasOpen = false
  $effect(() => {
    if (open && !wasOpen) {
      wasOpen = true
      if (initialTabs && initialTabs.length > 0) {
        tabs = initialTabs.map((t) => makeTab(t.label, t.icon ?? '', t.content))
      } else {
        tabs = [
          makeTab('Ringkasan', 'lucide:book-open', 'Konten tab pertama.'),
          makeTab('Contoh', 'lucide:code', 'Konten tab kedua.')
        ]
      }
      activeId = tabs[0]?.id ?? ''
      iconQuery = ''
      remoteIcons = []
    } else if (!open && wasOpen) {
      wasOpen = false
    }
  })

  // Runtime Iconify API search
  $effect(() => {
    if (!open) return
    const q = debouncedIconQuery.current.trim()
    const col = iconCollection
    if (!q) {
      remoteIcons = []
      loadingIcons = false
      return
    }
    const controller = new AbortController()
    let cancelled = false
    loadingIcons = true

    fetch(
      `https://api.iconify.design/search?query=${encodeURIComponent(q)}&prefixes=${col}&limit=36`,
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
        // Ignore aborted or offline requests
      })
      .finally(() => {
        if (!cancelled) loadingIcons = false
      })

    return () => {
      cancelled = true
      controller.abort()
    }
  })

  function addTab() {
    const t = makeTab(`Tab ${tabs.length + 1}`, '', '')
    tabs = [...tabs, t]
    activeId = t.id
  }

  function removeTab(id: string) {
    if (tabs.length <= 1) return
    const next = tabs.filter((t) => t.id !== id)
    tabs = next
    if (activeId === id) activeId = next[0]?.id ?? ''
  }

  function setTabIcon(iconFull: string) {
    if (!activeTab) return
    const idx = tabs.findIndex((t) => t.id === activeTab.id)
    if (idx !== -1) tabs[idx].icon = tabs[idx].icon === iconFull ? '' : iconFull
  }

  function iconUrl(iconFull: string): string {
    const [prefix, name] = iconFull.split(':')
    return `/api/icons/${prefix}/${name}`
  }

  function handleInsert() {
    const blocks = tabs
      .map((t) => {
        const lbl = (t.label.trim() || 'Tab').replaceAll('"', "'")
        const iconAttr = t.icon ? ` icon="${t.icon}"` : ''
        const body = t.content.trim()
        return `::tab{label="${lbl}"${iconAttr}}\n${body}\n::`
      })
      .join('\n\n')
    const snippet = isEditing ? `::tabs\n\n${blocks}\n\n::` : `\n::tabs\n\n${blocks}\n\n::\n`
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
    aria-label="Tabs Konten"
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
            <LucideColumns2 class="size-4.5" />
          </span>
          <div>
            <h3 class="text-sm font-semibold text-fg">
              {isEditing ? 'Edit Tabs Konten' : 'Buat Tabs Konten'}
            </h3>
            <p class="text-[11px] text-fg-subtle">
              Tambahkan ikon runtime dari Iconify (<code>lucide</code> &amp; <code>devicon</code>)
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Tutup modal tabs"
          onclick={onClose}
          class="cursor-pointer rounded-md p-1.5 text-fg-muted hover:bg-bg-muted hover:text-fg"
        >
          <LucideX class="size-4" />
        </button>
      </div>

      <!-- 1:1 Preview Tab Bar (drag-scroll horizontal, no scrollbar) -->
      <div class="mb-3 overflow-hidden rounded-xl border border-border bg-bg shrink-0">
        <div {@attach attachHorizontalDragScroll} class="doc-tabs-header">
          {#each tabs as tab (tab.id)}
            <div class={cn('doc-tab-btn shrink-0', activeTab?.id === tab.id && 'is-active')}>
              <button
                type="button"
                onclick={() => (activeId = tab.id)}
                class="inline-flex cursor-pointer items-center gap-1.5"
              >
                {#if tab.icon.startsWith('lucide:')}
                  <span
                    class="doc-tab-icon is-mask"
                    style={`-webkit-mask-image:url('${iconUrl(tab.icon)}');mask-image:url('${iconUrl(tab.icon)}');`}
                    aria-hidden="true"
                  ></span>
                {:else if tab.icon.startsWith('devicon:')}
                  <img class="doc-tab-icon" src={iconUrl(tab.icon)} alt="" width="14" height="14" />
                {/if}
                <span>{tab.label.trim() || 'Tab'}</span>
              </button>
              {#if tabs.length > 1}
                <button
                  type="button"
                  aria-label={`Hapus tab ${tab.label}`}
                  onclick={() => removeTab(tab.id)}
                  class="ml-0.5 cursor-pointer opacity-45 hover:text-rose-400 hover:opacity-100"
                >
                  <LucideTrash2 class="size-3" />
                </button>
              {/if}
            </div>
          {/each}
          <button
            type="button"
            onclick={addTab}
            class="mb-1 ml-1 inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-fg-subtle transition-colors hover:bg-bg-muted hover:text-accent-strong"
          >
            <LucidePlus class="size-3" />
            <span>Tab</span>
          </button>
        </div>
      </div>

      <!-- 2-Column Body: Left = Tab Editor, Right = Iconify Runtime Picker -->
      {#if activeTab}
        <div
          class="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] gap-3 lg:grid-cols-12 lg:grid-rows-none lg:gap-4"
        >
          <!-- Left: Label & Content -->
          <div class="flex min-h-0 flex-col gap-3 lg:col-span-7">
            <label class="block shrink-0">
              <span
                class="mb-1 block text-[10px] font-semibold tracking-wider text-fg-subtle uppercase"
              >
                Label Tab
              </span>
              <input
                type="text"
                value={activeTab.label}
                oninput={(e) => {
                  const idx = tabs.findIndex((t) => t.id === activeTab.id)
                  if (idx !== -1) tabs[idx].label = (e.currentTarget as HTMLInputElement).value
                }}
                placeholder="contoh: Ringkasan"
                class="h-9 w-full rounded-lg border border-border bg-bg px-3 text-xs text-fg focus:border-accent-strong focus:outline-none"
              />
            </label>

            <div
              class="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border bg-bg"
            >
              <div
                class="shrink-0 border-b border-border bg-bg-muted/60 px-3 py-1.5 text-[11px] font-medium text-fg-subtle"
              >
                Isi Tab (Markdown)
              </div>
              <UIScrollArea class="min-h-0 flex-1">
                <textarea
                  value={activeTab.content}
                  oninput={(e) => {
                    const idx = tabs.findIndex((t) => t.id === activeTab.id)
                    if (idx !== -1) {
                      tabs[idx].content = (e.currentTarget as HTMLTextAreaElement).value
                    }
                  }}
                  spellcheck="false"
                  aria-label="Isi tab"
                  class="min-h-full w-full resize-none overflow-hidden bg-transparent p-3 font-mono text-xs leading-relaxed text-fg [field-sizing:content] focus:outline-none"
                ></textarea>
              </UIScrollArea>
            </div>
          </div>

          <!-- Right: Iconify Runtime Picker -->
          <div
            class="flex min-h-0 flex-col overflow-hidden rounded-xl border border-border bg-bg lg:col-span-5"
          >
            <div class="shrink-0 space-y-2 border-b border-border bg-bg-muted/50 p-2.5">
              <div class="flex items-center justify-between gap-2">
                <div class="inline-flex rounded-lg border border-border bg-bg p-0.5">
                  <button
                    type="button"
                    onclick={() => (iconCollection = 'lucide')}
                    class={cn(
                      'cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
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
                      'cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors',
                      iconCollection === 'devicon'
                        ? 'bg-accent-soft text-accent-strong'
                        : 'text-fg-muted hover:text-fg'
                    )}
                  >
                    Tech (devicon)
                  </button>
                </div>

                {#if activeTab.icon}
                  <button
                    type="button"
                    onclick={() => setTabIcon(activeTab.icon)}
                    class="cursor-pointer text-[10px] font-medium text-rose-400 hover:underline"
                  >
                    Hapus Ikon
                  </button>
                {/if}
              </div>

              <div class="relative flex items-center">
                <LucideSearch
                  class="pointer-events-none absolute left-2.5 size-3.5 text-fg-subtle"
                />
                <input
                  type="text"
                  bind:value={iconQuery}
                  placeholder={`Cari ikon ${iconCollection}...`}
                  class="h-8 w-full rounded-lg border border-border bg-bg pr-8 pl-8 text-xs text-fg placeholder:text-fg-subtle focus:border-accent-strong focus:outline-none"
                />
                {#if loadingIcons}
                  <LucideLoaderCircle
                    class="absolute right-2.5 size-3.5 animate-spin text-fg-subtle"
                  />
                {/if}
              </div>
            </div>

            <UIScrollArea class="min-h-0 flex-1 p-2.5">
              {#if displayedIcons.length === 0 && !loadingIcons}
                <p class="py-8 text-center text-xs text-fg-subtle">
                  Ikon tidak ditemukan untuk &ldquo;{iconQuery}&rdquo;
                </p>
              {:else}
                <div class="grid grid-cols-4 gap-1.5 sm:grid-cols-6 lg:grid-cols-4">
                  {#each displayedIcons as name (name)}
                    <button
                      type="button"
                      title={`${iconCollection}:${name}`}
                      onclick={() => setTabIcon(`${iconCollection}:${name}`)}
                      class={cn(
                        'flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border p-2 text-[9px] transition-colors',
                        activeTab.icon === `${iconCollection}:${name}`
                          ? 'border-accent-strong bg-accent-soft text-accent-strong'
                          : 'border-border bg-bg-elevated text-fg-muted hover:border-border-strong hover:text-fg'
                      )}
                    >
                      {#if iconCollection === 'lucide'}
                        <span
                          class="size-4.5 bg-current [mask-position:center] [mask-repeat:no-repeat] [mask-size:contain]"
                          style={`-webkit-mask-image:url('/api/icons/lucide/${name}');mask-image:url('/api/icons/lucide/${name}');`}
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
                      <span class="w-full truncate text-center font-mono">{name}</span>
                    </button>
                  {/each}
                </div>
              {/if}
            </UIScrollArea>
          </div>
        </div>
      {/if}

      <!-- Footer -->
      <div class="mt-4 flex shrink-0 justify-end gap-2 border-t border-border pt-3">
        <UIButton variant="outline" size="sm" onclick={onClose}>Batal</UIButton>
        <UIButton variant="primary" size="sm" onclick={handleInsert}>
          {isEditing ? 'Simpan Perubahan' : 'Sisipkan Tabs'}
        </UIButton>
      </div>
    </div>
  </div>
{/if}
