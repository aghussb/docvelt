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
    fill="none"
    stroke="currentColor"
    stroke-linecap="round"
    stroke-linejoin="round"
    stroke-width="2"
    d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"
  />
</svg>
