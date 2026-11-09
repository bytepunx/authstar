<!--
	ADR-0065: Stripe Checkout's success_url lands here, on the host the user
	started from. A plain confirmation: the roles arrive once keep handles
	Stripe's checkout.session.completed webhook.
-->
<div class="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-4 px-4" data-testid="upgrade-success">
	<h1 class="text-2xl font-semibold">Thank you, your payment went through</h1>
	<p class="text-sm text-slate-600">
		Your new plan takes effect as soon as the payment is confirmed, usually within a minute.
	</p>
	<p class="text-sm text-slate-600">You can close this tab and return to the application.</p>
</div>
