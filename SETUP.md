# Suguna store activation

The public storefront lives in dist. The database schema and suguna-pay Edge Function have already been deployed to project wxvldyzpkyzuezlyvsrd. Never place a service-role key or a payment secret in dist.

## Deployment

Vercel deploys the committed `dist` folder from `main`. The root `vercel.json` overrides the old Vite preset. Run `node scripts/check-store.cjs` and `node scripts/test-login.cjs` locally. No package install is needed.

## Customer sign-in

The store checks the email through `suguna_signin_step`. Verified customers with a password enter it without an email. A new customer or an incomplete setup needs verification before choosing a password. Forgot password sends verification only when explicitly selected. The distinct screens reveal which login method an address uses. The database limits checks to 12 per minute per source address and does not store searched emails in that limiter.

The migration ending in `suguna_email_first_login.sql` is already active on the linked Supabase project. Apply the migrations in order on a new project. Add the exact production root URL, including the trailing slash, to [Supabase redirect URLs](https://supabase.com/dashboard/project/wxvldyzpkyzuezlyvsrd/auth/url-configuration) for same-browser email links. A numeric email code works without a redirect.

Email, new users and email confirmation are enabled. The Supabase site URL points to the published store. Keep confirmation enabled. The default sender is restricted to Supabase team addresses. Customers need an activated sender.

1. Have the owner verify their free Brevo account and sender address. Ensure transactional sending is active. Open [Brevo SMTP](https://app.brevo.com/settings/keys/smtp) and generate a dedicated SMTP key for Suguna.
2. In [Supabase SMTP](https://supabase.com/dashboard/project/wxvldyzpkyzuezlyvsrd/auth/smtp) enable custom SMTP. Set sender name to Suguna Home Appliances and sender address to the verified address. Use host `smtp-relay.brevo.com`, port `587`, the SMTP login shown by Brevo as username and the SMTP key as password. Leave a 60-second minimum interval. Save. Keep credentials out of the storefront and source files.
3. In [Email templates](https://supabase.com/dashboard/project/wxvldyzpkyzuezlyvsrd/auth/templates) apply [this template](supabase/templates/signin.html) to both Confirm sign up and Magic link or OTP. Use the subject “Your Suguna sign-in code”. Until this change, open verification links in the browser that requested them. Links return to the hosted site and require the original browser storage.
4. Enter a new email, verify it, choose a password and confirm the selected quantity appears. Sign out and test email and password, then password recovery. Check provider quotas and Supabase rate limits ahead of launch. The pickup number entered at checkout is unverified and is never used as a login credential.

## Payment

1. Use the owner's Razorpay account and a verified customer email for acceptance testing.
2. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in [Edge Function secrets](https://supabase.com/dashboard/project/wxvldyzpkyzuezlyvsrd/functions/secrets). Start with the matching test key pair. The sample file supabase/.env.example contains names only. Local .env changes do not update hosted secrets.
3. Configure automatic capture in Razorpay. Set up a payment.captured webhook at https://wxvldyzpkyzuezlyvsrd.supabase.co/functions/v1/suguna-pay and put the same dedicated RAZORPAY_WEBHOOK_SECRET on both sides. Webhooks allow payment confirmation if the customer closes the tab. Test a captured payment and a cancellation. The account panel shows recent orders.
4. Orders are for pickup in Erode. Before real payments, confirm inventory and replace the sample prices in dist/catalog.js and the matching SKU map in supabase/functions/suguna-pay/index.ts. Prices in the map are rupees. Orders store paise. Publish both together and update the price labels. Only after validating the live prices, set the matching live credentials, webhook secret and SUGUNA_LIVE_PRICES_CONFIRMED=true. Do not enable live capture with demo amounts.

[Supabase email settings](https://supabase.com/docs/guides/auth/auth-smtp) · [Brevo SMTP](https://help.brevo.com/hc/en-us/articles/7924908994450-Send-transactional-emails-using-Brevo-SMTP) · [Razorpay checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) · [Webhook verification](https://razorpay.com/docs/webhooks/validate-test/)
