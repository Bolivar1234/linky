import { getAwsClient, getAwsRegion } from '@/lib/aws';

/**
 * S3_ENDPOINT points uploads at any S3-compatible store, e.g. Cloudflare R2
 * (`https://<account_id>.r2.cloudflarestorage.com`, with AWS_REGION=auto).
 * Unset, it is AWS S3 in AWS_REGION. Either way requests stay path-style,
 * which R2 accepts too.
 */
export function getS3Endpoint(): string {
  const endpoint = process.env.S3_ENDPOINT?.trim();

  if (endpoint) {
    return endpoint.replace(/\/+$/, '');
  }

  return `https://s3.${getAwsRegion()}.amazonaws.com`;
}

/**
 * Single-shot signed PUT. Uploads are capped at 10MB by the route, so the
 * SDK's multipart machinery was never exercised.
 */
export async function putObject({
  bucket,
  key,
  body,
  contentType,
}: {
  bucket: string;
  key: string;
  body: Uint8Array;
  contentType: string;
}): Promise<void> {
  // Path-style. The bucket names contain dots (`production.glow.user-uploads`),
  // and S3's wildcard certificate only covers one label before
  // `.s3.<region>.amazonaws.com`, so a virtual-hosted URL fails the TLS
  // handshake and every upload 500s. The AWS SDK this replaced switched to
  // path-style for dotted buckets automatically.
  const url = `${getS3Endpoint()}/${bucket}/${key}`;

  const response = await getAwsClient().fetch(url, {
    // Explicit, so signing never depends on guessing service/region from a
    // custom endpoint's hostname. AWS_REGION is `auto` for R2.
    aws: { service: 's3', region: getAwsRegion() },
    method: 'PUT',
    body,
    headers: { 'Content-Type': contentType },
  });

  if (!response.ok) {
    throw new Error(
      `S3 PUT ${key} failed with ${response.status}: ${await response.text()}`
    );
  }
}
