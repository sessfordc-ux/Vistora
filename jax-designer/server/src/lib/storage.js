import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { v4 as uuid } from 'uuid';

const client = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;

export async function uploadBuffer(buffer, { folder = 'uploads', ext = 'png', mimeType = 'image/png' } = {}) {
  const key = `${folder}/${uuid()}.${ext}`;
  await client.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: mimeType,
  }));
  return `${PUBLIC_URL}/${key}`;
}

export async function getUploadUrl(folder = 'logos', ext = 'png') {
  const key = `${folder}/${uuid()}.${ext}`;
  const url = await getSignedUrl(client, new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: 'image/png',
  }), { expiresIn: 300 });
  return { uploadUrl: url, key, publicUrl: `${PUBLIC_URL}/${key}` };
}
