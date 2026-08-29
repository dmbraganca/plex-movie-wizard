// whatsapp-webhook — receives all inbound WhatsApp Cloud API traffic.
//
// GET  handles Meta's webhook verification handshake (proposal 11.5 step 2).
// POST handles inbound messages: matches the sender to a known user by
// phone number, accumulates text answers and photo uploads into an
// in-progress submission, and finalizes it once every configured question
// is answered and at least one photo has arrived (proposal 11.6).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendWhatsAppText, downloadWhatsAppMedia } from "../_shared/whatsapp.ts";
import { uploadToR2 } from "../_shared/r2.ts";
import { toCompressedWebp } from "../_shared/image.ts";

function supabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

function handleVerification(req: Request): Response {
  const url = new URL(req.url);
  const mode = url.searchParams.get("hub.mode");
  const token = url.searchParams.get("hub.verify_token");
  const challenge = url.searchParams.get("hub.challenge");

  if (mode === "subscribe" && token === Deno.env.get("WHATSAPP_VERIFY_TOKEN")) {
    return new Response(challenge ?? "", { status: 200 });
  }
  return new Response("Forbidden", { status: 403 });
}

// deno-lint-ignore no-explicit-any
function extractMessage(payload: any): any | null {
  return payload?.entry?.[0]?.changes?.[0]?.value?.messages?.[0] ?? null;
}

async function handleImageMessage(
  supabase: ReturnType<typeof supabaseAdmin>,
  userId: string,
  cycleId: string,
  mediaId: string,
) {
  const raw = await downloadWhatsAppMedia(mediaId);
  const compressed = await toCompressedWebp(raw, "image/jpeg");
  const key = `submissions/${userId}/${cycleId}/${crypto.randomUUID()}.webp`;
  const publicUrl = await uploadToR2(key, compressed, "image/webp");

  const { data: existing } = await supabase
    .from("in_progress_submissions")
    .select("*")
    .eq("user_id", userId)
    .eq("cycle_id", cycleId)
    .maybeSingle();

  const photoUrls = [...(existing?.photo_urls ?? []), publicUrl];

  await supabase.from("in_progress_submissions").upsert(
    {
      user_id: userId,
      cycle_id: cycleId,
      next_question_index: existing?.next_question_index ?? 0,
      answers: existing?.answers ?? {},
      photo_urls: photoUrls,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,cycle_id" },
  );
}

async function handleTextMessage(
  supabase: ReturnType<typeof supabaseAdmin>,
  userId: string,
  cycleId: string,
  text: string,
) {
  const { data: settings } = await supabase
    .from("settings")
    .select("questions")
    .eq("id", 1)
    .single();
  const questions: string[] = settings?.questions ?? [];

  const { data: existing } = await supabase
    .from("in_progress_submissions")
    .select("*")
    .eq("user_id", userId)
    .eq("cycle_id", cycleId)
    .maybeSingle();

  const nextIndex = existing?.next_question_index ?? 0;
  if (nextIndex >= questions.length) return; // all questions already answered

  const answers = { ...(existing?.answers ?? {}), [questions[nextIndex]]: text };

  await supabase.from("in_progress_submissions").upsert(
    {
      user_id: userId,
      cycle_id: cycleId,
      next_question_index: nextIndex + 1,
      answers,
      photo_urls: existing?.photo_urls ?? [],
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id,cycle_id" },
  );
}

async function maybeFinalizeSubmission(
  supabase: ReturnType<typeof supabaseAdmin>,
  userId: string,
  cycleId: string,
  senderPhone: string,
) {
  const { data: settings } = await supabase
    .from("settings")
    .select("questions")
    .eq("id", 1)
    .single();
  const totalQuestions = settings?.questions?.length ?? 0;

  const { data: progress } = await supabase
    .from("in_progress_submissions")
    .select("*")
    .eq("user_id", userId)
    .eq("cycle_id", cycleId)
    .maybeSingle();

  if (!progress) return;
  const allQuestionsAnswered = progress.next_question_index >= totalQuestions;
  const hasPhoto = progress.photo_urls.length > 0;
  if (!allQuestionsAnswered || !hasPhoto) return;

  await supabase.from("submissions").insert({
    user_id: userId,
    cycle_id: cycleId,
    answers: progress.answers,
    photo_urls: progress.photo_urls,
  });
  await supabase
    .from("in_progress_submissions")
    .delete()
    .eq("user_id", userId)
    .eq("cycle_id", cycleId);

  await sendWhatsAppText(senderPhone, "Got it, thanks! 🎉");
}

async function handlePost(req: Request): Promise<Response> {
  const payload = await req.json();
  const message = extractMessage(payload);
  if (!message) return new Response("OK", { status: 200 }); // status updates etc.

  const senderPhone: string = message.from.startsWith("+") ? message.from : `+${message.from}`;
  const supabase = supabaseAdmin();

  const { data: user } = await supabase
    .from("users")
    .select("id")
    .eq("phone_number", senderPhone)
    .eq("active", true)
    .maybeSingle();

  if (!user) {
    // Unrecognized sender — ignore safely (proposal 11.8, test 8).
    return new Response("OK", { status: 200 });
  }

  const { data: rotationState } = await supabase
    .from("rotation_state")
    .select("current_cycle_id")
    .eq("id", 1)
    .single();
  const cycleId = rotationState!.current_cycle_id;

  try {
    if (message.type === "image") {
      await handleImageMessage(supabase, user.id, cycleId, message.image.id);
    } else if (message.type === "text") {
      await handleTextMessage(supabase, user.id, cycleId, message.text.body);
    }
    await maybeFinalizeSubmission(supabase, user.id, cycleId, senderPhone);
  } catch (err) {
    console.error("Failed to process inbound WhatsApp message:", err);
  }

  return new Response("OK", { status: 200 });
}

Deno.serve(async (req: Request) => {
  if (req.method === "GET") return handleVerification(req);
  if (req.method === "POST") return await handlePost(req);
  return new Response("Method not allowed", { status: 405 });
});
