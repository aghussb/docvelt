<script lang="ts">
  import { cn, type ClassValue } from '$lib/utils/cn'

  let props: { class?: ClassValue } = $props()
</script>

<!-- Icon from Lucide - https://github.com/lucide-icons/lucide/blob/main/LICENSE -->
<svg
  class={cn(props.class)}
  xmlns="http://www.w3.org/2000/svg"
  width="1em"
  height="1em"
  viewBox="0 0 24 24"
>
  <path
    fill="currentColor"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="1.5"
    d="M4.037 4.688a.495.495 0 0 1 .651-.651l16 6.5a.5.5 0 0 1-.063.947l-6.124 1.58a2 2 0 0 0-1.438 1.435l-1.579 6.126a.5.5 0 0 1-.947.063z"
  />
</svg>
