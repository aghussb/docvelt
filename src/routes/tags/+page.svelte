<script lang="ts">
  import LucideArrowLeft from '$lib/components/icons/lucide/LucideArrowLeft.svelte'
  import LucideArrowRight from '$lib/components/icons/lucide/LucideArrowRight.svelte'
  import LucideSearch from '$lib/components/icons/lucide/LucideSearch.svelte'
  import LucideTag from '$lib/components/icons/lucide/LucideTag.svelte'
  import UIContainer from '$lib/components/ui/UIContainer.svelte'
  import { fuzzyFilter } from '$lib/utils/fuzzy'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
  const tagsData = $derived(data.tagsData)

  let query = $state('')
  let selectedTag = $state<string | null>(null)
  let viewTab = $state<'tags' | 'missing-tags' | 'missing-desc'>('tags')

  const filteredTags = $derived(
    query.trim() ? fuzzyFilter(tagsData.tags, query, (t) => t.tag) : tagsData.tags
  )

  const activeGroup = $derived(
    selectedTag ? (tagsData.tags.find((t) => t.tag === selectedTag) ?? null) : null
  )
</script>

<svelte:head>
  <title>Explorer Tag — .docvelt</title>
</svelte:head>

<UIContainer class="max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
  <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <a
        href="/"
        class="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-fg-subtle hover:text-fg"
      >
        <LucideArrowLeft class="size-3.5" />
        <span>Kembali ke Beranda</span>
      </a>
      <h1 class="text-2xl font-bold tracking-tight text-fg">Explorer #Tag</h1>
      <p class="mt-1 text-sm text-fg-muted">
        {tagsData.tags.length} tag unik dari {tagsData.totalDocs} halaman lintas koleksi.
      </p>
    </div>

    <div class="relative w-full sm:w-64">
      <LucideSearch
        class="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-fg-subtle"
      />
      <input
        type="text"
        bind:value={query}
        placeholder="Cari tag..."
        aria-label="Cari tag"
        class="h-9 w-full rounded-lg border border-border bg-bg pr-3 pl-9 text-xs text-fg focus:border-accent-strong focus:outline-none"
      />
    </div>
  </div>

  <!-- Tabs -->
  <div class="mb-5 flex flex-wrap items-center gap-2 border-b border-border pb-3">
    <button
      type="button"
      onclick={() => (viewTab = 'tags')}
      class={viewTab === 'tags'
        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg'}
    >
      <LucideTag class="size-3.5" />
      <span>Semua Tag ({tagsData.tags.length})</span>
    </button>
    <button
      type="button"
      onclick={() => (viewTab = 'missing-tags')}
      class={viewTab === 'missing-tags'
        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg'}
    >
      <span>Tanpa Tag ({tagsData.missingTags.length})</span>
    </button>
    <button
      type="button"
      onclick={() => (viewTab = 'missing-desc')}
      class={viewTab === 'missing-desc'
        ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent-strong'
        : 'inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-bg px-3 py-1.5 text-xs font-medium text-fg-muted hover:text-fg'}
    >
      <span>Tanpa Deskripsi ({tagsData.missingDescription.length})</span>
    </button>
  </div>

  {#if viewTab === 'tags'}
    <!-- Tag Cloud -->
    <div class="mb-6 flex flex-wrap gap-2">
      {#each filteredTags as group (group.tag)}
        <button
          type="button"
          onclick={() => (selectedTag = selectedTag === group.tag ? null : group.tag)}
          class={selectedTag === group.tag
            ? 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent-strong bg-accent-soft px-3 py-1 text-xs font-semibold text-accent-strong'
            : 'inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-3 py-1 text-xs font-medium text-fg transition-colors hover:border-border-strong'}
        >
          <span>#{group.tag}</span>
          <span class="rounded-full bg-bg-muted px-1.5 py-0.5 text-[10px] text-fg-subtle">
            {group.count}
          </span>
        </button>
      {/each}
    </div>

    {#if activeGroup}
      <div class="space-y-2">
        <h2 class="mb-3 text-sm font-semibold text-fg">
          Dokumen dengan tag <span class="text-accent-strong">#{activeGroup.tag}</span>
        </h2>
        <div class="grid gap-2 sm:grid-cols-2">
          {#each activeGroup.docs as doc (doc.slug)}
            <a
              href={doc.href}
              class="rounded-xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-strong/50 hover:bg-bg-muted/40"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="truncate text-sm font-semibold text-fg">{doc.title}</span>
                <span
                  class="shrink-0 rounded-full border border-border bg-bg px-2 py-0.5 text-[10px] text-fg-subtle"
                >
                  {doc.collection}
                </span>
              </div>
              {#if doc.description}
                <p class="mt-1 line-clamp-1 text-xs text-fg-muted">{doc.description}</p>
              {/if}
            </a>
          {/each}
        </div>
      </div>
    {:else}
      <p
        class="rounded-xl border border-dashed border-border px-4 py-8 text-center text-xs text-fg-subtle"
      >
        Pilih salah satu #tag di atas untuk melihat daftar dokumennya.
      </p>
    {/if}
  {:else if viewTab === 'missing-tags'}
    <div class="grid gap-2 sm:grid-cols-2">
      {#each tagsData.missingTags as doc (doc.slug)}
        <a
          href={data.readOnly ? `/docs/${doc.slug}` : `/edit/${doc.slug}`}
          class="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-strong/50"
        >
          <div class="min-w-0">
            <div class="truncate text-sm font-semibold text-fg">{doc.title}</div>
            <div class="truncate font-mono text-[11px] text-fg-subtle">content/{doc.slug}.md</div>
          </div>
          <span
            class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-strong"
          >
            <span>{data.readOnly ? 'Buka' : 'Edit'}</span>
            <LucideArrowRight class="size-3 shrink-0" />
          </span>
        </a>
      {/each}
    </div>
  {:else}
    <div class="grid gap-2 sm:grid-cols-2">
      {#each tagsData.missingDescription as doc (doc.slug)}
        <a
          href={data.readOnly ? `/docs/${doc.slug}` : `/edit/${doc.slug}`}
          class="flex items-center justify-between gap-3 rounded-xl border border-border bg-bg-elevated p-3.5 transition-colors hover:border-accent-strong/50"
        >
          <div class="min-w-0">
            <div class="truncate text-sm font-semibold text-fg">{doc.title}</div>
            <div class="truncate font-mono text-[11px] text-fg-subtle">content/{doc.slug}.md</div>
          </div>
          <span
            class="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-strong"
          >
            <span>{data.readOnly ? 'Buka' : 'Edit'}</span>
            <LucideArrowRight class="size-3 shrink-0" />
          </span>
        </a>
      {/each}
    </div>
  {/if}
</UIContainer>
