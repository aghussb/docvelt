<script lang="ts">
  import DocEditPageSection from '$lib/components/pages/docs/DocEditPageSection.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()
</script>

<svelte:head>
  <title>Edit: {data.doc.meta.title} — docvelt</title>
  <meta name="robots" content="noindex, nofollow" />
</svelte:head>

<div>
  <DocEditPageSection doc={data.doc} />
</div>
