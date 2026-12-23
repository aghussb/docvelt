<script lang="ts">
  import DocWorkspaceSection from '$lib/components/pages/docs/DocWorkspaceSection.svelte'
  import type { PageProps } from './$types'

  let { data }: PageProps = $props()

  const pageTitle = $derived(`${data.doc.meta.title} — docvelt`)
  const pageDescription = $derived(
    data.doc.meta.description || `Dokumentasi ${data.doc.meta.title} di docvelt.`
  )
</script>

<svelte:head>
  <title>{pageTitle}</title>
  <meta name="description" content={pageDescription} />
  <meta property="og:title" content={pageTitle} />
  <meta property="og:description" content={pageDescription} />
  <meta property="og:type" content="article" />
  <meta name="robots" content="index, follow" />
</svelte:head>

<div>
  <DocWorkspaceSection
    doc={data.doc}
    backlinks={data.backlinks}
    prevDoc={data.prevDoc}
    nextDoc={data.nextDoc}
  />
</div>
