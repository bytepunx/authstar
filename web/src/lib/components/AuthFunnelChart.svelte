<script lang="ts" module>
	/** Logins one identity provider saw: those that succeeded and those that failed. */
	export interface AuthFunnelProvider {
		provider: string
		succeeded: number
		failed: number
	}

	/** One failure reason category and how many logins failed with it. */
	export interface AuthFunnelFailure {
		reason: string
		count: number
	}
</script>

<script lang="ts">
	// The Auth Funnel screen's chart (ADR-0059, story web/007): attempts,
	// successes, and failures by provider as grouped bars, and the failure
	// breakdown by reason. Invite/code redemption is a count, never a rate:
	// chronicle has no issuance figures to divide by. Plain SVG, no charting
	// library (design/tech/tech-stack.md).
	let {
		providers,
		failureReasons,
		signupConversion = null,
		redemptions = null,
	}: {
		providers: AuthFunnelProvider[]
		failureReasons: AuthFunnelFailure[]
		signupConversion?: { signups: number; logins: number } | null
		redemptions?: number | null
	} = $props()

	const W = 600
	const ROW = 44
	const LEFT = 120
	const BAR = 12
	const PLOT = W - LEFT - 48

	let rows = $derived(providers.map((p) => ({ ...p, attempts: p.succeeded + p.failed })))
	let max = $derived(Math.max(1, ...rows.map((r) => r.attempts)))
	let height = $derived(Math.max(1, rows.length) * ROW + 8)
	let reasonMax = $derived(Math.max(1, ...failureReasons.map((r) => r.count)))

	function width(n: number, of: number): number {
		return (n / of) * PLOT
	}

	const BARS = [
		{ key: 'attempts', label: 'Attempts', fill: 'fill-slate-400' },
		{ key: 'succeeded', label: 'Succeeded', fill: 'fill-emerald-600' },
		{ key: 'failed', label: 'Failed', fill: 'fill-rose-600' },
	] as const
</script>

<figure data-testid="auth-funnel-chart" class="flex w-full flex-col gap-6">
	{#if rows.length === 0}
		<p data-testid="auth-funnel-empty" class="text-sm text-slate-500">No login attempts in this period.</p>
	{:else}
		<div>
			<h3 class="mb-2 text-sm font-medium text-slate-700">Logins by provider</h3>
			<svg role="img" aria-labelledby="auth-funnel-providers-title" viewBox={`0 0 ${W} ${height}`} class="w-full">
				<title id="auth-funnel-providers-title">Login attempts, successes, and failures by provider</title>
				{#each rows as row, i (row.provider)}
					<g data-testid={`auth-funnel-provider-${row.provider}`} transform={`translate(0 ${i * ROW + 4})`}>
						<text x={LEFT - 8} y={BAR * 1.5 + 4} text-anchor="end" class="fill-slate-700 text-xs">{row.provider}</text>
						{#each BARS as bar, j (bar.key)}
							<rect x={LEFT} y={j * BAR} width={width(row[bar.key], max)} height={BAR - 2} class={bar.fill}>
								<title>{bar.label}: {row[bar.key]}</title>
							</rect>
							<text x={LEFT + width(row[bar.key], max) + 4} y={j * BAR + BAR - 3} class="fill-slate-500 text-xs">{row[bar.key]}</text>
						{/each}
					</g>
				{/each}
			</svg>
			<table class="sr-only">
				<caption>Logins by provider</caption>
				<thead><tr><th>Provider</th><th>Attempts</th><th>Succeeded</th><th>Failed</th></tr></thead>
				<tbody>
					{#each rows as row (row.provider)}
						<tr data-testid="auth-funnel-provider-row">
							<td>{row.provider}</td><td>{row.attempts}</td><td>{row.succeeded}</td><td>{row.failed}</td>
						</tr>
					{/each}
				</tbody>
			</table>
			<ul class="mt-2 flex gap-4 text-xs text-slate-600">
				{#each BARS as bar (bar.key)}
					<li class="flex items-center gap-1">
						<svg viewBox="0 0 10 10" class="h-3 w-3" aria-hidden="true"><rect width="10" height="10" class={bar.fill} /></svg>
						{bar.label}
					</li>
				{/each}
			</ul>
		</div>
	{/if}

	<div>
		<h3 class="mb-2 text-sm font-medium text-slate-700">Failures by reason</h3>
		{#if failureReasons.length === 0}
			<p data-testid="auth-funnel-no-failures" class="text-sm text-slate-500">No failed logins.</p>
		{:else}
			<ul class="flex flex-col gap-1">
				{#each failureReasons as failure (failure.reason)}
					<li data-testid={`auth-funnel-reason-${failure.reason}`} class="flex items-center gap-2 text-sm">
						<span class="w-28 shrink-0 text-slate-700">{failure.reason}</span>
						<svg viewBox={`0 0 ${PLOT} 10`} class="h-3 flex-1" aria-hidden="true">
							<rect width={width(failure.count, reasonMax)} height="10" class="fill-rose-600" />
						</svg>
						<span class="w-12 text-right text-slate-600">{failure.count}</span>
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	{#if signupConversion || redemptions !== null}
		<dl class="grid grid-cols-2 gap-4 text-sm">
			{#if signupConversion}
				<div data-testid="auth-funnel-signup-conversion">
					<dt class="text-slate-500">Signups / logins</dt>
					<dd class="text-lg font-semibold text-slate-900">{signupConversion.signups} / {signupConversion.logins}</dd>
				</div>
			{/if}
			{#if redemptions !== null}
				<div data-testid="auth-funnel-redemptions">
					<dt class="text-slate-500">Invite and code redemptions</dt>
					<dd class="text-lg font-semibold text-slate-900">{redemptions}</dd>
				</div>
			{/if}
		</dl>
	{/if}
</figure>
