# Vacaycious digital guides

A responsive PDF storefront based on the supplied Vacaycious page references. It includes a home page, searchable guide collection, product pages with previews, cart, Razorpay checkout, private PDF delivery, and a password-protected product admin.

The six starter products are **sample planning workbooks**, clearly marked on the site. Each costs ₹299. Replace their PDFs in `/admin`, or upload new products with a cover image and PDF. The sample files are three-page templates, not researched destination guides.

## Hosted setup

The Site uses D1 for products and orders, and a private R2 bucket for PDF and uploaded cover files. The admin password and signing secrets are configured as hosted secret environment variables. Admin access is at `/admin`, with the password requested for this build.

Before taking real payments, add these hosted runtime secrets in the Site's environment settings and deploy a version that includes the new environment revision:

| Key | Purpose |
| --- | --- |
| `RAZORPAY_KEY_ID` | Razorpay checkout key ID |
| `RAZORPAY_KEY_SECRET` | Matching secret key, used only on the server |
| `RAZORPAY_WEBHOOK_SECRET` | Secret for the Razorpay webhook endpoint |
| `RESEND_API_KEY` | Resend API key for delivery emails |
| `EMAIL_FROM` | Sender address on a domain verified in Resend |

Use a matching Razorpay test-key pair to test checkout, then switch both keys to a live-key pair when ready. Enable automatic payment capture. Configure a Razorpay webhook for the `payment.captured` event at `https://YOUR-SITE/api/webhooks/razorpay`, using the same `RAZORPAY_WEBHOOK_SECRET`. The server verifies Razorpay's checkout signature, fetches the payment, and checks its captured state, order ID, currency and amount before allowing any download. The webhook retries pending email delivery when the email provider is configured. The email includes download links and a private receipt link.

Keep `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET`, and `DOWNLOAD_SECRET` as secret environment variables. The latter two must be stable across deploys so admin sessions and purchase links remain valid. Changing `DOWNLOAD_SECRET` invalidates all previously emailed links.

## Local development

Use Node 22.13 or later:

```sh
npm install
cp .env.example .dev.vars
# Edit .dev.vars. For local admin testing, set ADMIN_PASSWORD=12345678
# and set ADMIN_SESSION_SECRET and DOWNLOAD_SECRET to random strings.
npm run build
cp .dev.vars dist/server/.dev.vars
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_dazzling_mikhail_rasputin.sql
npm start
```

The default local URL is printed by Wrangler. Run the D1 migration only once per local database. The hosted Sites deployment applies migrations separately. `.dev.vars`, local data, build output, and credentials are ignored by Git.

## Design and content notes

The design follows the supplied home and product-page references: aubergine typography, warm ivory background, destination imagery, a guide grid, gallery, guide contents, and related products. Screenshot text such as unverified ratings, review counts, discounts and traveller totals was treated as visual reference, not factual marketing copy. Consultation and package sections currently lead visitors to the guide collection; the previously discussed contact form can be added later.

Destination photos are from [Unsplash](https://unsplash.com/license). Brand assets and local fonts came from the existing Vacaycious source in this project.
