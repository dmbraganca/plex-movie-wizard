// Resize to max 1600px on the long edge and re-encode as WebP before
// upload, per proposal section 5 — cuts a ~4MB phone photo to ~600-800KB
// with no visible quality loss. jSquash's codecs are WASM, so they run
// without native dependencies inside the Deno Edge Functions runtime.
import decodeJpeg, { init as initJpegDecode } from "https://esm.sh/@jsquash/jpeg@1.4.0/decode";
import decodePng, { init as initPngDecode } from "https://esm.sh/@jsquash/png@2.1.0/decode";
import encodeWebp, { init as initWebpEncode } from "https://esm.sh/@jsquash/webp@1.4.0/encode";
import resize, { initResize } from "https://esm.sh/@jsquash/resize@1.1.1";

const MAX_DIMENSION = 1600;

let initialized = false;

async function ensureInit(): Promise<void> {
  if (initialized) return;
  await Promise.all([
    initJpegDecode(),
    initPngDecode(),
    initWebpEncode(),
    initResize(),
  ]);
  initialized = true;
}

function decodeFor(contentType: string, bytes: Uint8Array) {
  if (contentType.includes("png")) return decodePng(bytes);
  return decodeJpeg(bytes); // WhatsApp sends JPEG for photos in practice
}

function scaledDimensions(width: number, height: number): { width: number; height: number } {
  const longEdge = Math.max(width, height);
  if (longEdge <= MAX_DIMENSION) return { width, height };
  const scale = MAX_DIMENSION / longEdge;
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

// Returns WebP-encoded bytes, resized so no dimension exceeds MAX_DIMENSION.
export async function toCompressedWebp(
  bytes: Uint8Array,
  contentType: string,
): Promise<Uint8Array> {
  await ensureInit();

  const decoded = await decodeFor(contentType, bytes);
  const { width, height } = scaledDimensions(decoded.width, decoded.height);

  const resized =
    width === decoded.width && height === decoded.height
      ? decoded
      : await resize(decoded, { width, height });

  const encoded = await encodeWebp(resized, { quality: 80 });
  return new Uint8Array(encoded);
}
