// select-next-user — cron-triggered per settings.cadence.
// Implements the shuffle-bag pick (proposal section 7): refills the pool
// with every active user, shuffled, whenever it runs empty, then pops one
// name and pings the admin with a copy-paste-ready "your turn" message.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { sendWhatsAppText } from "../_shared/whatsapp.ts";

function supabaseAdmin() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

function shuffled<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

Deno.serve(async (_req: Request) => {
  const supabase = supabaseAdmin();

  const { data: settings } = await supabase
    .from("settings")
    .select("*")
    .eq("id", 1)
    .single();
  const { data: rotationState } = await supabase
    .from("rotation_state")
    .select("*")
    .eq("id", 1)
    .single();

  if (!settings || !rotationState) {
    return new Response("Settings or rotation_state not initialized", { status: 500 });
  }

  let pool = rotationState.remaining_pool as string[];
  let cycleId = rotationState.current_cycle_id as string;

  if (pool.length === 0) {
    const { data: activeUsers } = await supabase
      .from("users")
      .select("id")
      .eq("active", true);

    if (!activeUsers || activeUsers.length === 0) {
      return new Response("No active users in the pool", { status: 200 });
    }

    pool = shuffled(activeUsers.map((u) => u.id));
    cycleId = crypto.randomUUID();
  }

  const pickedId = pool.pop()!;
  const { data: pickedUser } = await supabase
    .from("users")
    .select("name, phone_number")
    .eq("id", pickedId)
    .single();

  if (!pickedUser) {
    return new Response(`Picked user ${pickedId} not found`, { status: 500 });
  }

  await supabase
    .from("rotation_state")
    .update({
      current_cycle_id: cycleId,
      remaining_pool: pool,
      last_picked_user_id: pickedId,
      last_picked_at: new Date().toISOString(),
    })
    .eq("id", 1);

  const firstQuestion = settings.questions?.[0] ?? "Share a moment from your week!";
  await sendWhatsAppText(
    settings.admin_phone_number,
    `It's ${pickedUser.name}'s turn! Message: "${firstQuestion}, and send a photo!"`,
  );

  return new Response(
    JSON.stringify({ picked: pickedUser.name, cycleId, remaining: pool.length }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
});
