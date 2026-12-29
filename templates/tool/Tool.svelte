<script lang="ts">
  import type { Lang } from '@/site/i18n';

  let { lang }: { lang: Lang } = $props();
</script>

<!-- The tool goes here. -->
<div class="sheet" data-lang={lang}></div>

<style>
  .sheet { min-height: 320px; border: 1px solid var(--line-strong); border-bottom: 5px solid var(--tool); border-radius: 10px; background: var(--bg); }
</style>
