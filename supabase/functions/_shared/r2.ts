// Cloudflare R2 upload via its S3-compatible API. aws4fetch is a minimal
// SigV4 signer with no native dependencies, so it runs fine inside the
// Deno-based Supabase Edge Functions runtime.
import { AwsClient } from "https://esm.sh/aws4fetch@1.0.20";

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

function r2Client(): AwsClient {
  return new AwsClient({
    accessKeyId: requireEnv("R2_ACCESS_KEY_ID"),
    secretAccessKey: requireEnv("R2_SECRET_ACCESS_KEY"),
    service: "s3",
    region: "auto",
  });
}

function endpoint(): string {
  const accountId = requireEnv("R2_ACCOUNT_ID");
  return `https://${accountId}.r2.cloudflarestorage.com`;
}

// Uploads bytes to the configured bucket and returns the public URL
// (R2_PUBLIC_URL must point at a public bucket or custom domain).
export async function uploadToR2(
  key: string,
  bytes: Uint8Array,
  contentType: string,
): Promise<string> {
  const bucket = requireEnv("R2_BUCKET_NAME");
  const publicUrl = requireEnv("R2_PUBLIC_URL");
  const client = r2Client();

  const res = await client.fetch(`${endpoint()}/${bucket}/${key}`, {
    method: "PUT",
    body: bytes,
    headers: { "Content-Type": contentType },
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`R2 upload failed (${res.status}): ${errText}`);
  }

  return `${publicUrl.replace(/\/$/, "")}/${key}`;
}
