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

export async function getUploadPresignedUrl({
    key,
    contentType,
    expiresIn = 300,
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

export async function getDownloadPresignedUrl({
    key,
    filename,
    expiresIn = 900,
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

export async function deleteR2Object(key: string) {
    const command = new DeleteObjectCommand({
        Bucket: env.R2_BUCKET_NAME,
        Key: key,
    });

    return r2Client.send(command);
}
