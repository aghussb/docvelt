<script lang="ts">
  import LucideBold from '$lib/components/icons/lucide/LucideBold.svelte'
  import LucideItalic from '$lib/components/icons/lucide/LucideItalic.svelte'
  import LucideLink from '$lib/components/icons/lucide/LucideLink.svelte'
  import LucideStrikethrough from '$lib/components/icons/lucide/LucideStrikethrough.svelte'
  import LucideSubscript from '$lib/components/icons/lucide/LucideSubscript.svelte'
  import LucideSuperscript from '$lib/components/icons/lucide/LucideSuperscript.svelte'
  import LucideUnderline from '$lib/components/icons/lucide/LucideUnderline.svelte'
  import UITooltip from '$lib/components/ui/UITooltip.svelte'

  let {
    onWrapSelection
  }: {
    onWrapSelection: (before: string, after: string, placeholder: string) => void
  } = $props()
</script>

<!-- Inline Text Formatting -->
<div
  role="group"
  aria-label="Format teks"
  class="inline-flex h-7 items-center divide-x divide-border rounded-md border border-border bg-bg"
>
  <UITooltip text="Tebal (**x**)">
    <button
      type="button"
      aria-label="Tebal"
      onclick={() => onWrapSelection('**', '**', 'tebal')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center rounded-l-md text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideBold class="size-3.5" />
    </button>
  </UITooltip>
  <UITooltip text="Miring (*x*)">
    <button
      type="button"
      aria-label="Miring"
      onclick={() => onWrapSelection('*', '*', 'miring')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideItalic class="size-3.5" />
    </button>
  </UITooltip>
  <UITooltip text="Underline (<u>x</u>)">
    <button
      type="button"
      aria-label="Underline"
      onclick={() => onWrapSelection('<u>', '</u>', 'garis bawah')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideUnderline class="size-3.5" />
    </button>
  </UITooltip>
  <UITooltip text="Strikethrough (~~x~~)">
    <button
      type="button"
      aria-label="Strikethrough"
      onclick={() => onWrapSelection('~~', '~~', 'coret')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideStrikethrough class="size-3.5" />
    </button>
  </UITooltip>
  <UITooltip text="Subscript (<sub>x</sub>)">
    <button
      type="button"
      aria-label="Subscript"
      onclick={() => onWrapSelection('<sub>', '</sub>', 'sub')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideSubscript class="size-3.5" />
    </button>
  </UITooltip>
  <UITooltip text="Superscript (<sup>x</sup>)">
    <button
      type="button"
      aria-label="Superscript"
      onclick={() => onWrapSelection('<sup>', '</sup>', 'sup')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center rounded-r-md text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideSuperscript class="size-3.5" />
    </button>
  </UITooltip>
</div>

<!-- Link -->
<div
  role="group"
  aria-label="Tautan"
  class="inline-flex h-7 items-center rounded-md border border-border bg-bg"
>
  <UITooltip text="Tautan ([teks](url))">
    <button
      type="button"
      aria-label="Tautan"
      onclick={() => onWrapSelection('[', '](https://example.com)', 'teks tautan')}
      class="inline-flex h-full w-7 cursor-pointer items-center justify-center rounded-md text-fg transition-colors hover:bg-bg-muted motion-reduce:transition-none"
    >
      <LucideLink class="size-3.5" />
    </button>
  </UITooltip>
</div>
