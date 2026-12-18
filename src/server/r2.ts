import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "~/env";

const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: env.R2_ACCESS_KEY_ID,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY,
  },
});

/**
 * Generates a short-lived presigned URL so the browser can upload
 * a file (e.g., user avatar or curriculum PDF/ZIP) directly to R2.
 */
export async function getUploadPresignedUrl({
  key,
  contentType,
  expiresIn = 300, // 5 minutes
}: {
  key: string;
  contentType: string;
  expiresIn?: number;
}) {
  const command = new PutObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(r2Client, command, { expiresIn });

  return {
    uploadUrl,
    key,
    publicUrl: env.R2_PUBLIC_URL ? `${env.R2_PUBLIC_URL}/${key}` : null,
  };
}

/**
 * Generates a secure, time-limited download URL for private files
 * (e.g., paid curriculum PDFs or ZIP bundles).
 * Optional `filename` forces the browser to download with a clean file name.
 */
export async function getDownloadPresignedUrl({
  key,
  filename,
  expiresIn = 900, // 15 minutes
}: {
  key: string;
  filename?: string;
  expiresIn?: number;
}) {
  const command = new GetObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
    ...(filename
      ? { ResponseContentDisposition: `attachment; filename="${filename}"` }
      : {}),
  });

  return getSignedUrl(r2Client, command, { expiresIn });
}

/**
 * Deletes a file from R2 (useful when a user replaces their avatar
 * or when you update a curriculum file version).
 */
export async function deleteR2Object(key: string) {
  const command = new DeleteObjectCommand({
    Bucket: env.R2_BUCKET_NAME,
    Key: key,
  });

  return r2Client.send(command);
}

