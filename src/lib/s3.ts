import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../config/env";

/** File extension per accepted image content type. */
const EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
};

let client: S3Client | null = null;

function s3(): S3Client {
  if (!client) {
    client = new S3Client({
      region: env.s3.region,
      credentials: {
        accessKeyId: env.s3.accessKeyId,
        secretAccessKey: env.s3.secretAccessKey,
      },
    });
  }
  return client;
}

/** The public URL for an object key (CDN base if configured, else the S3 URL). */
export function publicUrlFor(key: string): string {
  const base = env.s3.publicBaseUrl
    ? env.s3.publicBaseUrl.replace(/\/+$/, "")
    : `https://${env.s3.bucket}.s3.${env.s3.region}.amazonaws.com`;
  return `${base}/${key}`;
}

/**
 * Create a short-lived presigned PUT URL for uploading a tenant's logo, plus the
 * public URL the object will be served from. The client PUTs the file directly
 * to `uploadUrl` with the same `Content-Type`, then stores `fileUrl`.
 *
 * Note: no ACL is set on the object — make the bucket/prefix public-read via a
 * bucket policy (or serve through `S3_PUBLIC_BASE_URL` / a CDN).
 */
export async function presignLogoUpload(opts: {
  tenantId: string;
  contentType: string;
}): Promise<{ uploadUrl: string; fileUrl: string; key: string }> {
  const ext = EXT[opts.contentType] ?? "bin";
  const key = `tenants/${opts.tenantId}/logo-${Date.now()}.${ext}`;
  const command = new PutObjectCommand({
    Bucket: env.s3.bucket,
    Key: key,
    ContentType: opts.contentType,
  });
  const uploadUrl = await getSignedUrl(s3(), command, { expiresIn: 300 }); // 5 min
  return { uploadUrl, fileUrl: publicUrlFor(key), key };
}
