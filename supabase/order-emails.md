# Order emails (switched off until you add an email service)

The shop emails are built and wired into the order flow, but nothing is sent until the settings below exist.
Until then the site behaves exactly as before.

## What gets sent

| To | Email | When |
|---|---|---|
| Buyer | Order confirmation (with the seller's contact number) | Payment goes through |
| Buyer | Order confirmed / ready, on its way or posted / completed | The seller moves the order forward |
| Buyer | Refund issued | An order is cancelled and refunded |
| Seller | New order (buyer details, what they earn) | Payment goes through |
| Seller | Order cancelled | The buyer cancels a paid order |
| Seller | Payout sent | The seller is paid |
| You | Listing waiting for approval | A seller adds a listing |
| You | Payout failed / refund failed | Stripe refuses it |
| You | New seller joined | A shop is opened |

## Switching it on (later, once you have a domain)

1. Create a free account at resend.com and verify your domain there.
2. Add these in Vercel (Settings, Environment Variables), then redeploy:
   - `EMAIL_API_KEY`: your Resend API key
   - `EMAIL_FROM`: for example `Grown Nearby <orders@yourdomain.co.uk>`
   - `ADMIN_NOTIFY_EMAIL`: your own address for admin alerts (commas for several)
   - `SITE_URL`: optional, for example `https://yourdomain.co.uk`
3. Place a test order with Stripe's test card and check the emails arrive.

Never paste these keys into chat or commit them.

## Changing the wording

- Words: `lib/email/templates.ts`
- Look: `lib/email/layout.ts`
- Who gets what: `lib/email/notify.ts`

## Previews

Open `supabase/order-email-preview/index.html` in your browser to see every email with sample data.
