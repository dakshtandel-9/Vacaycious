import assert from "node:assert/strict";
import test from "node:test";
import { Readable } from "node:stream";
import { S3Client } from "@aws-sdk/client-s3";
import { isR2MediaKey, readR2Config, r2MediaUrl, type R2Config } from "../lib/r2-config";
import { createR2Storage, r2ErrorStatus } from "../lib/r2-storage";

const env = { R2_ACCOUNT_ID: "a".repeat(32), R2_ACCESS_KEY_ID: "test-access-key", R2_SECRET_ACCESS_KEY: "test-secret", R2_BUCKET_NAME: "travel-media" };
const result = readR2Config(env);
if (!result.ready) throw new Error("Test configuration invalid");
const config: R2Config = result.config;
const key = "guide-media/00000000-0000-4000-8000-000000000001.png";

test("missing R2 settings report only variable names, never credential values", () => {
  const result = readR2Config({ R2_ACCESS_KEY_ID: "secret-value-must-not-leak" });
  assert.equal(result.ready, false);
  assert.ok(JSON.stringify(result).includes("R2_ACCOUNT_ID"));
  assert.ok(!JSON.stringify(result).includes("secret-value-must-not-leak"));
});

test("R2 endpoints belong to the configured Cloudflare account", () => {
  assert.equal(config.endpoint, `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`);
  assert.equal(readR2Config({ ...env, R2_ENDPOINT: `https://${env.R2_ACCOUNT_ID}.eu.r2.cloudflarestorage.com` }).ready, true);
  assert.equal(readR2Config({ ...env, R2_ACCOUNT_ID: "", CLOUDFLARE_ACCOUNT_ID: env.R2_ACCOUNT_ID }).ready, true);
  for (const endpoint of ["http://localhost:1234", "https://example.com", `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com?token=secret`, `https://user:password@${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`]) assert.equal(readR2Config({ ...env, R2_ENDPOINT: endpoint }).ready, false);
});

test("default media URLs use the app; optional CDN URLs preserve their path prefix", () => {
  assert.equal(r2MediaUrl(config, key), `/api/media/${key}`);
  const cdn = readR2Config({ ...env, R2_PUBLIC_URL: "https://media.example.com/store/" });
  assert.equal(cdn.ready, true);
  if (cdn.ready) assert.equal(r2MediaUrl(cdn.config, key), `https://media.example.com/store/${key}`);
  for (const url of [config.endpoint, "http://example.com", "https://user:password@example.com", "https://example.com?token=secret"]) assert.equal(readR2Config({ ...env, R2_PUBLIC_URL: url }).ready, false);
});

test("public reads are restricted to generated media keys and allowed file types", () => {
  assert.equal(isR2MediaKey(key), true);
  for (const invalid of ["private/secret.pdf", "guide-media/../secret.pdf", "guide-media/file.html", key.replace(".png", ".svg"), `${key}?secret=1`, "guide-media/arbitrary.png"]) {
    assert.equal(isR2MediaKey(invalid), false, invalid);
    assert.throws(() => r2MediaUrl(config, invalid));
  }
});

test("R2 SDK signs uploads, preserves file bytes and reads them as a web stream", async () => {
  const bytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
  const seen: { method: string; path: string; headers: Record<string, string>; body: unknown }[] = [];
  const client = new S3Client({ region: "auto", endpoint: config.endpoint, forcePathStyle: true, credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED", requestHandler: {
    async handle(request: { method: string; path: string; headers: Record<string, string>; body?: unknown }) {
      seen.push({ method: request.method, path: request.path, headers: request.headers, body: request.body });
      if (request.method === "PUT") return { response: { statusCode: 200, headers: { etag: '"image-etag"' }, body: Readable.from([]) } };
      if (request.path.endsWith(".png")) return { response: { statusCode: 200, headers: { "content-type": "image/png", "content-length": String(bytes.length), etag: '"image-etag"' }, body: Readable.from([bytes]) } };
      return { response: { statusCode: 200, headers: { "content-type": "application/xml" }, body: Readable.from(['<ListBucketResult xmlns="http://s3.amazonaws.com/doc/2006-03-01/"><Name>travel-media</Name><KeyCount>0</KeyCount><IsTruncated>false</IsTruncated></ListBucketResult>']) } };
    },
  } });
  const storage = createR2Storage(config, client);
  await storage.check();
  assert.equal(await storage.upload(key, bytes, "image/png"), `/api/media/${key}`);
  const upload = seen.find((request) => request.method === "PUT")!;
  assert.equal(upload.path, `/travel-media/${key}`);
  assert.deepEqual(upload.body, bytes);
  assert.equal(upload.headers["content-type"], "image/png");
  assert.equal(upload.headers["cache-control"], "public,max-age=31536000,immutable");
  assert.ok(upload.headers.authorization.startsWith("AWS4-HMAC-SHA256"));
  const downloaded = await storage.read(key, '"previous-etag"');
  assert.equal(downloaded.ETag, '"image-etag"');
  assert.deepEqual(Buffer.from(await new Response(downloaded.Body!.transformToWebStream()).arrayBuffer()), bytes);
  assert.equal(seen.at(-1)?.headers["if-none-match"], '"previous-etag"');
});

test("invalid keys fail before any object operation and R2 statuses remain available", async () => {
  let called = false;
  const client = new S3Client({ requestHandler: { async handle() { called = true; throw new Error("Should not make a request"); } } });
  const storage = createR2Storage(config, client);
  await assert.rejects(storage.upload("private/secret.pdf", Buffer.from("x"), "application/pdf"));
  await assert.rejects(storage.read("private/secret.pdf"));
  assert.equal(called, false);
  assert.equal(r2ErrorStatus({ $metadata: { httpStatusCode: 403 } }), 403);
  assert.equal(r2ErrorStatus(null), undefined);
});

const video = "guide-media/00000000-0000-4000-8000-000000000002.mp4";

test("reel uploads get a 15-minute PUT URL bound to the video's type and exact size", async () => {
  assert.equal(isR2MediaKey(video), true);
  assert.equal(isR2MediaKey(video.replace(".mp4", ".webm")), true);
  assert.equal(isR2MediaKey(video.replace(".mp4", ".mov")), false);
  const storage = createR2Storage(config);
  const url = new URL(await storage.uploadUrl(video, "video/mp4", 1234));
  assert.equal(url.origin, config.endpoint);
  assert.equal(url.pathname, `/travel-media/${video}`);
  assert.equal(url.searchParams.get("X-Amz-Expires"), "900");
  assert.deepEqual(url.searchParams.get("X-Amz-SignedHeaders")?.split(";"), ["content-length", "content-type", "host"]);
  assert.ok(!url.toString().includes(config.secretAccessKey));
  assert.equal(storage.url(video), `/api/media/${video}`);
  await assert.rejects(storage.uploadUrl("private/clip.mp4", "video/mp4", 1));
});

test("ranged reads ask R2 for only the requested bytes", async () => {
  let range: string | undefined;
  const client = new S3Client({ region: "auto", endpoint: config.endpoint, forcePathStyle: true, credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey }, requestChecksumCalculation: "WHEN_REQUIRED", responseChecksumValidation: "WHEN_REQUIRED", requestHandler: {
    async handle(request: { headers: Record<string, string> }) {
      range = request.headers.range;
      return { response: { statusCode: 206, headers: { "content-type": "video/mp4", "content-range": "bytes 0-3/10", "content-length": "4" }, body: Readable.from([Buffer.from("ftyp")]) } };
    },
  } });
  const object = await createR2Storage(config, client).read(video, undefined, "bytes=0-3");
  assert.equal(range, "bytes=0-3");
  assert.equal(object.ContentRange, "bytes 0-3/10");
});
