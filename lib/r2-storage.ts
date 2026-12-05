import { DeleteObjectCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { isR2MediaKey, r2MediaUrl, type R2Config } from "./r2-config";

/** The server passes credentials explicitly; no storage keys are exposed to client components. */
export function createR2Storage(config: R2Config, client = new S3Client({
  region: "auto",
  endpoint: config.endpoint,
  forcePathStyle: true,
  credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
  maxAttempts: 2,
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
})) {
  return {
    async check() {
      // Bucket-scoped Object Read & Write credentials can list their own media prefix.
      await client.send(new ListObjectsV2Command({ Bucket: config.bucket, Prefix: "guide-media/", MaxKeys: 1 }), { abortSignal: AbortSignal.timeout(8000) });
    },
    async upload(key: string, bytes: Buffer, contentType: string) {
      if (!isR2MediaKey(key)) throw new Error("Invalid media key");
      await client.send(new PutObjectCommand({ Bucket: config.bucket, Key: key, Body: bytes, ContentType: contentType, ContentLength: bytes.length, CacheControl: "public,max-age=31536000,immutable" }), { abortSignal: AbortSignal.timeout(30000) });
      return r2MediaUrl(config, key);
    },
    /** A 15-minute URL the admin's browser can PUT exactly one file to. Its type and byte size are part of the signature. */
    async uploadUrl(key: string, contentType: string, size: number) {
      if (!isR2MediaKey(key)) throw new Error("Invalid media key");
      return getSignedUrl(client, new PutObjectCommand({ Bucket: config.bucket, Key: key, ContentType: contentType, ContentLength: size }), { expiresIn: 900, signableHeaders: new Set(["content-type", "content-length"]) });
    },
    url(key: string) { return r2MediaUrl(config, key); },
    /** Deleting a key that is already gone succeeds, so a retried cleanup is safe. */
    async remove(key: string) {
      if (!isR2MediaKey(key)) throw new Error("Invalid media key");
      await client.send(new DeleteObjectCommand({ Bucket: config.bucket, Key: key }), { abortSignal: AbortSignal.timeout(10000) });
    },
    async read(key: string, ifNoneMatch?: string, range?: string) {
      if (!isR2MediaKey(key)) throw new Error("Invalid media key");
      return client.send(new GetObjectCommand({ Bucket: config.bucket, Key: key, ...(ifNoneMatch && { IfNoneMatch: ifNoneMatch }), ...(range && { Range: range }) }), { abortSignal: AbortSignal.timeout(10000) });
    },
  };
}

export function r2ErrorStatus(error: unknown) {
  return (error as { $metadata?: { httpStatusCode?: number } } | null)?.$metadata?.httpStatusCode;
}
