<script lang="ts" module>
	/** One period of the active-users series: its label and its unique users. */
	export interface ActiveUsersPoint {
		period: string
		count: number
	}
</script>

<script lang="ts">
	// One component, two renderings of the same series (ADR-0059, ADR-0061):
	// full size is the Analytics section's chart, compact is the Overview
	// tile's headline number and sparkline. Plain SVG, no charting library
	// (design/tech/tech-stack.md).
	let {
		series,
		compact = false,
		label = 'Active users',
	}: { series: ActiveUsersPoint[]; compact?: boolean; label?: string } = $props()

	const FULL = { width: 600, height: 240, left: 48, right: 16, top: 16, bottom: 40 }
	const SPARK = { width: 120, height: 32 }

	let latest = $derived(series.length > 0 ? series[series.length - 1] : null)
	let max = $derived(Math.max(1, ...series.map((p) => p.count)))

	function points(width: number, height: number, padLeft = 0, padTop = 0): string {
		const step = series.length > 1 ? width / (series.length - 1) : 0
		return series
			.map((p, i) => {
				const x = padLeft + (series.length > 1 ? i * step : width / 2)
				const y = padTop + height - (p.count / max) * height
				return `${x.toFixed(1)},${y.toFixed(1)}`
			})
			.join(' ')
	}

	let plotWidth = FULL.width - FULL.left - FULL.right
	let plotHeight = FULL.height - FULL.top - FULL.bottom
	// Label at most about eight periods on the x axis so labels never overlap.
	let labelEvery = $derived(Math.max(1, Math.ceil(series.length / 8)))

	function xAt(i: number): number {
		return FULL.left + (series.length > 1 ? (i * plotWidth) / (series.length - 1) : plotWidth / 2)
	}
</script>

{#if series.length === 0}
	<p data-testid="active-users-empty" class="text-sm text-slate-500">No active users in this period.</p>
{:else if compact}
	<div data-testid="active-users-compact" class="flex items-end justify-between gap-4">
		<div>
			<p data-testid="active-users-headline" class="text-3xl font-semibold text-slate-900">
				{latest?.count.toLocaleString('en-US')}
			</p>
			<p class="text-xs text-slate-500">{label}, {latest?.period}</p>
		</div>
		<svg
			data-testid="active-users-sparkline"
			role="img"
			aria-label={`${label} sparkline, ${series.length} periods`}
			viewBox={`0 0 ${SPARK.width} ${SPARK.height}`}
			class="h-8 w-28 text-slate-700"
		>
			<polyline points={points(SPARK.width, SPARK.height - 2, 0, 1)} fill="none" stroke="currentColor" stroke-width="1.5" />
		</svg>
	</div>
{:else}
	<figure data-testid="active-users-chart" class="w-full">
		<svg
			role="img"
			aria-labelledby="active-users-chart-title"
			viewBox={`0 0 ${FULL.width} ${FULL.height}`}
			class="w-full text-slate-700"
		>
			<title id="active-users-chart-title">{label} per period</title>
			<line x1={FULL.left} y1={FULL.top + plotHeight} x2={FULL.left + plotWidth} y2={FULL.top + plotHeight} stroke="currentColor" class="text-slate-300" />
			<line x1={FULL.left} y1={FULL.top} x2={FULL.left} y2={FULL.top + plotHeight} stroke="currentColor" class="text-slate-300" />
			<text x={FULL.left - 6} y={FULL.top + 4} text-anchor="end" class="fill-slate-500 text-xs">{max}</text>
			<text x={FULL.left - 6} y={FULL.top + plotHeight} text-anchor="end" class="fill-slate-500 text-xs">0</text>
			<polyline points={points(plotWidth, plotHeight, FULL.left, FULL.top)} fill="none" stroke="currentColor" stroke-width="2" />
			{#each series as point, i (point.period)}
				<circle cx={xAt(i)} cy={FULL.top + plotHeight - (point.count / max) * plotHeight} r="3" class="fill-slate-700" />
				{#if i % labelEvery === 0}
					<text data-testid="active-users-x-label" x={xAt(i)} y={FULL.height - FULL.bottom + 18} text-anchor="middle" class="fill-slate-500 text-xs">{point.period}</text>
				{/if}
			{/each}
		</svg>
		<table class="sr-only">
			<caption>{label} per period</caption>
			<thead><tr><th>Period</th><th>Active users</th></tr></thead>
			<tbody>
				{#each series as point (point.period)}
					<tr data-testid="active-users-row"><td>{point.period}</td><td>{point.count}</td></tr>
				{/each}
			</tbody>
		</table>
	</figure>
{/if}
