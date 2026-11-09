<!--
	ADR-0065: Stripe Checkout's cancel_url lands here, on the host the user
	started from. Nothing was charged and nothing changed.
-->
<div class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4" data-testid="upgrade-cancelled">
	<h1 class="text-2xl font-semibold">Checkout cancelled</h1>
	<p class="text-sm text-slate-600">You were not charged, and your plan has not changed.</p>
	<p class="text-sm text-slate-600">
		You can close this tab and return to the application, or <a href="/_authstar/upgrade" class="underline">choose a plan again</a>.
	</p>
</div>
