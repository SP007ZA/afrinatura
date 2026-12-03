import { S3Client, GetObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'crypto';

let s3Client: S3Client | undefined;

function getS3Config() {
  const endpoint = process.env.AWS_ENDPOINT_URL_S3;
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
  const bucket = process.env.S3_BUCKET;
  const region = process.env.AWS_REGION;
  const publicUrlBase = process.env.NEXT_PUBLIC_MEDIA_PUBLIC_URL?.replace(/\/+$/, '')
    || (endpoint?.includes('.amazonaws.com') && bucket && region
      ? `https://${bucket}.s3.${region}.amazonaws.com`
      : undefined);
  const missing = [
    !endpoint && 'AWS_ENDPOINT_URL_S3',
    !accessKeyId && 'AWS_ACCESS_KEY_ID',
    !secretAccessKey && 'AWS_SECRET_ACCESS_KEY',
    !bucket && 'S3_BUCKET',
  ].filter((key): key is string => Boolean(key));

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error(`Missing upload configuration: ${missing.join(', ')}`);
  }

  if (!s3Client) {
    s3Client = new S3Client({
      region: region ?? 'auto',
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return { client: s3Client, bucket, publicUrlBase };
}

export async function presignUpload(contentType: string, ext: string) {
  const { client, bucket, publicUrlBase } = getS3Config();
  const key = `uploads/${new Date().getFullYear()}/${randomUUID()}.${ext}`;
  const cmd = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    ContentType: contentType,
  });
  const uploadUrl = await getSignedUrl(client, cmd, { expiresIn: 300 });
  const mediaPath = key.split('/').map(encodeURIComponent).join('/');
  const publicUrl = publicUrlBase ? `${publicUrlBase}/${mediaPath}` : `/api/media/${mediaPath}`;
  return { key, uploadUrl, publicUrl };
}

export async function presignView(key: string) {
  const { client, bucket } = getS3Config();
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 3600 });
}