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
    d="M21 12a9 9 0 1 1-6.219-8.56"
  />
</svg>
