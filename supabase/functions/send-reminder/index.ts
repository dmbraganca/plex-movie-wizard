// send-reminder — cron-triggered (Phase 5). If the currently picked
// person still has an incomplete submission after REMINDER_AFTER_DAYS,
// nudge the admin so they can re-ping or skip to the next person.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendWhatsAppText } from "../_shared/whatsapp.ts";

const DEFAULT_REMINDER_AFTER_DAYS = 3;

function supabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

Deno.serve(async (_req: Request) => {
  const supabase = supabaseAdmin();
  const reminderAfterDays = Number(
    Deno.env.get("REMINDER_AFTER_DAYS") ?? DEFAULT_REMINDER_AFTER_DAYS,
  );

  const { data: settings } = await supabase
    .from("settings")
    .select("admin_phone_number")
    .eq("id", 1)
    .single();
  const { data: rotationState } = await supabase
    .from("rotation_state")
    .select("*")
    .eq("id", 1)
    .single();

  if (!settings || !rotationState?.last_picked_user_id || !rotationState.last_picked_at) {
    return new Response("Nothing picked yet", { status: 200 });
  }

  const daysSincePicked =
    (Date.now() - new Date(rotationState.last_picked_at).getTime()) / (1000 * 60 * 60 * 24);
  if (daysSincePicked < reminderAfterDays) {
    return new Response("Not due for a reminder yet", { status: 200 });
  }

  const { data: submitted } = await supabase
    .from("submissions")
    .select("id")
    .eq("user_id", rotationState.last_picked_user_id)
    .eq("cycle_id", rotationState.current_cycle_id)
    .maybeSingle();

  if (submitted) {
    return new Response("Already submitted", { status: 200 });
  }

  const { data: pickedUser } = await supabase
    .from("users")
    .select("name")
    .eq("id", rotationState.last_picked_user_id)
    .single();

  await sendWhatsAppText(
    settings.admin_phone_number,
    `Reminder: ${pickedUser?.name ?? "This week's pick"} hasn't submitted yet ` +
      `(${Math.floor(daysSincePicked)} days). Re-ping them, or skip to the next person in /admin.`,
  );

  return new Response("Reminder sent", { status: 200 });
});
