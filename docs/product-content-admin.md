Product page content is now managed in `/admin/guides`. Choose **Edit**, or **Create product** for a new guide/package using the same page layout. New products start as unpublished sample workbooks.

Each product has separate controls for the hero, four highlights, inside cards, showcase mockup, destination cards, purchase offer, final CTA, page preview, bottom payment bar and pop-up. Use the bundled Lucide icon picker for icon fields. Mockups are single uploaded images. Card collections support adding, removing and reordering items; the hero highlights always have exactly four items.

Use `{price}` in button labels to insert the current selling price. Prices are entered in rupees, stored in paise, and read by the product page, catalog, cart, checkout and order API. Timed offers have a product-specific deadline. Turn the offer off to sell at the regular price. Finished guides require a PDF; sample editions may use the generated workbook. Package products currently use the same digital delivery and checkout as guides.

**Preview draft** opens the unsaved page without changing the cart, buying or opening promotional pop-ups. Unsaved edits are protected when following admin navigation links or reloading the page. **Save changes** updates published content immediately. Uncheck **Published** to keep a product hidden from the public catalog and checkout. Changing a URL slug removes the previous page URL; existing links should be updated accordingly.

`/admin/content` is the single shared editor for client reels, written traveller reviews and FAQs, including their headings and the FAQ contact card. These sections are shared across all guide/package detail pages. Existing sample clips, sample review markers and illustrative-photo markers are retained until edited. Homepage editorial sections remain separate.

Persistence uses Firestore `catalogProducts/{id}` and `siteContent/guideShared`, accessed only by the Firebase Admin SDK. Server actions verify the admin session, validate content, reject duplicate slugs, check revisions to prevent overwriting another editor's work, and invalidate cached storefront content. Existing catalog entries supply defaults until first saved. Newly created product URLs are supported without rebuilding the app.

The editors check upload availability once on opening. When Storage is unavailable, a setup notice links to Cloudflare R2 and provides a **Check again** button. Upload controls remain disabled while hosted image/PDF URL fields stay editable.

Uploads use Cloudflare R2 with server-only S3 credentials. Follow [the R2 setup guide](cloudflare-r2.md) to configure the account ID, access key, secret key and bucket name. JPG, PNG, WebP and PDF files up to 4 MB are supported. Each upload uses a unique object path. By default the bucket stays private and uploaded product media is served through the app; an optional R2_PUBLIC_URL supports an already-connected media domain. For larger PDFs, paste a hosted HTTPS URL. Client reels upload directly to R2 (MP4/WebM up to 100 MB, 1080 × 1920 px recommended) once the bucket has the CORS rule in [the R2 guide](cloudflare-r2.md#client-reels-video-uploads); a direct MP4/WebM file link also works, but a social media page link does not. Image fields also accept local `/assets/...` paths. Uploaded content is intended for public product pages; do not upload private customer documents.

Without Firebase Admin configuration, the public storefront retains its existing catalog defaults. With Firebase configured, database errors surface instead of silently reverting prices. Checkout remains in the project's existing test-payment mode; this editor does not enable live payments.

Validation checks can run without installing another test runner:

```sh
npx tsc --outDir /tmp/vacaycious-content-tests --module commonjs --target es2021 --esModuleInterop --skipLibCheck --jsx react-jsx tests/guide-content.test.ts
NODE_PATH="$PWD/node_modules" node --test /tmp/vacaycious-content-tests/tests/guide-content.test.js
```
