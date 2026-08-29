import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

type Settings = {
  cadence: string;
  questions: string[];
  admin_phone_number: string;
};

type RotationState = {
  last_picked_user_id: string | null;
  last_picked_at: string | null;
};

type UserRow = {
  id: string;
  name: string;
  phone_number: string;
  active: boolean;
};

export default function AdminPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [rotationState, setRotationState] = useState<RotationState | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [pickedName, setPickedName] = useState<string | null>(null);
  const [questionsText, setQuestionsText] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved">("idle");

  async function loadAll() {
    const [{ data: settingsRow }, { data: rotationRow }, { data: userRows }] = await Promise.all([
      supabase.from("settings").select("*").eq("id", 1).single(),
      supabase.from("rotation_state").select("*").eq("id", 1).single(),
      supabase.from("users").select("id, name, phone_number, active").order("name"),
    ]);

    setSettings(settingsRow);
    setRotationState(rotationRow);
    setUsers(userRows ?? []);
    setQuestionsText((settingsRow?.questions ?? []).join("\n"));

    if (rotationRow?.last_picked_user_id) {
      const picked = userRows?.find((u) => u.id === rotationRow.last_picked_user_id);
      setPickedName(picked?.name ?? null);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function saveSettings() {
    if (!settings) return;
    setSaveStatus("saving");
    const questions = questionsText.split("\n").map((q) => q.trim()).filter(Boolean);
    await supabase
      .from("settings")
      .update({ cadence: settings.cadence, questions, admin_phone_number: settings.admin_phone_number })
      .eq("id", 1);
    setSaveStatus("saved");
    await loadAll();
  }

  async function toggleActive(user: UserRow) {
    await supabase.from("users").update({ active: !user.active }).eq("id", user.id);
    await loadAll();
  }

  if (!settings) return <p>Loading...</p>;

  const turnMessage =
    pickedName && settings.questions.length > 0
      ? `It's your turn this week! Reply with a photo and answer: ${settings.questions[0]}`
      : null;

  return (
    <div>
      <h1>Admin</h1>

      <div className="card">
        <h2>Current pick</h2>
        {pickedName ? (
          <>
            <p>
              <strong>{pickedName}</strong>
              {rotationState?.last_picked_at &&
                ` — picked ${new Date(rotationState.last_picked_at).toLocaleDateString()}`}
            </p>
            {turnMessage && (
              <>
                <p>Copy this into WhatsApp:</p>
                <div className="copy-box">{turnMessage}</div>
              </>
            )}
          </>
        ) : (
          <p>No one has been picked yet — the select-next-user job runs on the configured cadence.</p>
        )}
      </div>

      <div className="card">
        <h2>Settings</h2>
        <div className="field">
          <label htmlFor="cadence">Cadence</label>
          <select
            id="cadence"
            value={settings.cadence}
            onChange={(e) => setSettings({ ...settings, cadence: e.target.value })}
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="questions">Questions (one per line)</label>
          <textarea
            id="questions"
            rows={4}
            value={questionsText}
            onChange={(e) => setQuestionsText(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="adminPhone">Admin WhatsApp number</label>
          <input
            id="adminPhone"
            value={settings.admin_phone_number}
            onChange={(e) => setSettings({ ...settings, admin_phone_number: e.target.value })}
          />
        </div>
        <button onClick={saveSettings} disabled={saveStatus === "saving"}>
          {saveStatus === "saving" ? "Saving..." : "Save settings"}
        </button>
        {saveStatus === "saved" && <span style={{ marginLeft: 8 }}>Saved!</span>}
      </div>

      <div className="card">
        <h2>Family members</h2>
        {users.map((user) => (
          <div key={user.id} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0" }}>
            <span>
              {user.name} <small>({user.phone_number})</small>
            </span>
            <button onClick={() => toggleActive(user)}>{user.active ? "Pause" : "Unpause"}</button>
          </div>
        ))}
      </div>
    </div>
  );
}
