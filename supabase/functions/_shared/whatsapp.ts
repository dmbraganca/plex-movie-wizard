// Thin client for the WhatsApp Cloud API (direct from Meta, no BSP).
// Used by whatsapp-webhook (confirmation replies) and select-next-user /
// send-reminder (admin notifications).

const GRAPH_VERSION = "v20.0";

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export async function sendWhatsAppText(to: string, body: string): Promise<void> {
  const token = requireEnv("WHATSAPP_TOKEN");
  const phoneNumberId = requireEnv("WHATSAPP_PHONE_NUMBER_ID");

  const res = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body },
      }),
    },
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`WhatsApp send failed (${res.status}): ${errText}`);
  }
}

// Image messages only carry a media ID. Fetching the bytes is a two-step
// authenticated call: resolve the ID to a short-lived download URL, then
// fetch that URL (see proposal section 11.5, step 6).
export async function downloadWhatsAppMedia(mediaId: string): Promise<Uint8Array> {
  const token = requireEnv("WHATSAPP_TOKEN");

  const metaRes = await fetch(
    `https://graph.facebook.com/${GRAPH_VERSION}/${mediaId}`,
    { headers: { Authorization: `Bearer ${token}` } },
  );
  if (!metaRes.ok) {
    throw new Error(`Failed to resolve media ${mediaId}: ${metaRes.status}`);
  }
  const meta = await metaRes.json();

  const fileRes = await fetch(meta.url, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!fileRes.ok) {
    throw new Error(`Failed to download media ${mediaId}: ${fileRes.status}`);
  }
  return new Uint8Array(await fileRes.arrayBuffer());
}
