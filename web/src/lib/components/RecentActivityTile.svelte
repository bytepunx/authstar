<script lang="ts">
	// Overview's Recent Activity tile (ADR-0061, story web/002): tower's newest
	// activity entries, with the "acting as" label on operator-driven ones.
	// It reads tower's feed alone until keep and herald serve their activity
	// routes, and links nowhere until a "view all activity" screen exists.
	import type { ActivityEntry } from '../server/clients/tower'

	let { result }: { result: Promise<{ state: 'loaded'; data: ActivityEntry[] } | { state: 'unavailable' }> } =
		$props()
</script>

<section data-testid="tile-recent-activity" class="rounded border border-slate-200 p-4">
	<header>
		<h2 class="text-sm font-semibold text-slate-900">Recent activity</h2>
	</header>
	<div class="mt-3">
		{#await result}
			<p data-testid="tile-loading" class="text-sm text-slate-500">Loading…</p>
		{:then tile}
			{#if tile.state === 'unavailable'}
				<p data-testid="tile-unavailable" class="text-sm text-slate-500">Unavailable: activity did not answer.</p>
			{:else if tile.data.length === 0}
				<p data-testid="activity-empty" class="text-sm text-slate-500">No activity yet.</p>
			{:else}
				<ul class="flex flex-col gap-2 text-sm">
					{#each tile.data as entry, i (i)}
						<li data-testid="activity-entry" class="flex flex-col">
							<span class="text-slate-900">{entry.summary}</span>
							<span class="text-xs text-slate-500">
								<time datetime={entry.timestamp}>{entry.timestamp}</time>
								{#if entry.actingAs}
									<span data-testid="activity-acting-as">· acting as {entry.actingAs}</span>
								{/if}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		{/await}
	</div>
</section>
