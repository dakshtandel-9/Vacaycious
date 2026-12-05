Admin file uploads use Cloudflare R2. Firebase Authentication, Firestore product content and order storage continue using the existing Firebase project. Existing local assets and saved external URLs continue to work.

1. In Cloudflare, open **R2 Object Storage** and create or choose a bucket for this store's product media.
2. Under **Manage R2 API Tokens**, create an R2 S3 API token with **Object Read & Write** scoped to this bucket. This integration does not need permission to create/delete buckets or manage the account.
3. Add the following to `.env.local` and the deployed app's server environment. Keep credentials out of `NEXT_PUBLIC_` variables and client code:

   ```dotenv
   R2_ACCOUNT_ID=your_cloudflare_account_id
   R2_ACCESS_KEY_ID=your_r2_s3_access_key_id
   R2_SECRET_ACCESS_KEY=your_r2_s3_secret_access_key
   R2_BUCKET_NAME=your-bucket-name
   ```

4. Restart the development server after changing environment values, or redeploy for hosting changes. Open a product editor and press **Check again**. The server checks access to the bucket's `guide-media/` prefix. Once connected, the upload buttons become available.

The default S3 endpoint is `https://<account-id>.r2.cloudflarestorage.com` with region `auto`. If your bucket uses a jurisdiction-specific endpoint, set `R2_ENDPOINT` to the exact endpoint Cloudflare shows (for example, `https://<account-id>.eu.r2.cloudflarestorage.com`). Credentials are used only by the server. They are never returned by the status endpoint or upload response.

The R2 bucket can remain private. Uploaded files use random object keys under `guide-media/`; the app returns stable `/api/media/guide-media/<uuid>.<extension>` URLs and streams only these product-media keys through its media route. It cannot browse the bucket or serve other object prefixes. Images and PDFs uploaded through this editor are intended for product pages and retain the store's existing public media/download behaviour. This does not add verified-payment gating to PDF downloads.

For direct CDN delivery, optionally connect a public media domain to the bucket and set `R2_PUBLIC_URL=https://media.example.com`. This setting is only for a domain you have already connected and enabled; the app does not change bucket visibility or DNS. The `r2.dev` URL can be used for development, while Cloudflare recommends a custom domain for production. Keep the S3 endpoint in `R2_ENDPOINT`, never in `R2_PUBLIC_URL`.

Images and PDFs up to 4 MB upload through the same-origin Next.js route, with MIME/signature checks and admin authentication.

### Client reels (video uploads)

Reels are too large for a Vercel function request body (4.5 MB), so **Shared page content → Client reels** uploads them straight from the admin's browser to R2. The server checks the admin session and signs a 15-minute PUT URL for one new `guide-media/<uuid>.mp4|webm` key, bound to that file's type and exact size. After the upload, the server reads the first bytes back, deletes anything that isn't an MP4/WebM video, and only then gives the editor the media URL. MP4 (H.264) and WebM up to 100 MB are accepted; recommended size is 1080 × 1920 px (9:16). Covers are ordinary image uploads, and one is made from the video's first second when a reel has none.

Browser uploads need a CORS rule on the bucket. In Cloudflare, open **R2 → your bucket → Settings → CORS Policy** and add every address the admin is used from:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3001", "https://your-live-domain.com"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

`PUT` allows the upload; `GET` lets **Pick a frame** read frames from reels hosted on `R2_PUBLIC_URL`. The bucket stays private for writes: only the signed URLs can write. If the rule is missing, the editor says so and shows this rule with the current address filled in. The `/api/media` route passes byte ranges through, so Safari can play reels even without `R2_PUBLIC_URL`, but a public media domain is recommended for video so playback doesn't run through the app's functions.

If the editor reports a missing bucket, check `R2_BUCKET_NAME` and `R2_ENDPOINT`. If it reports access denied, check that these are R2 **S3** access credentials with Object Read & Write for this particular bucket, rather than a general Cloudflare API token.

Official setup references: [R2 authentication](https://developers.cloudflare.com/r2/api/tokens/), [AWS SDK v3 for R2](https://developers.cloudflare.com/r2/examples/aws/aws-sdk-js-v3/), [public media/custom domains](https://developers.cloudflare.com/r2/buckets/public-buckets/).
