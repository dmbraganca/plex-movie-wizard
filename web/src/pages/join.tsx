import { FormEvent, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function JoinPage() {
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "done" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setErrorMessage("");

    const { error } = await supabase.from("users").insert({ name, phone_number: phoneNumber });

    if (error) {
      setStatus("error");
      setErrorMessage(error.message);
      return;
    }
    setStatus("done");
  }

  if (status === "done") {
    return (
      <div className="card">
        <h2>You're in! 🎉</h2>
        <p>
          {name}, you've joined the family rotation. Watch WhatsApp for your turn — reply
          right in the chat with your answer and a photo.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1>Join the family rotation</h1>
      <p>Enter your name and WhatsApp number so we know when it's your turn.</p>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input
          id="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="phone">WhatsApp number (E.164, e.g. +15551234567)</label>
        <input
          id="phone"
          type="tel"
          pattern="\+[0-9]{8,15}"
          placeholder="+15551234567"
          value={phoneNumber}
          onChange={(e) => setPhoneNumber(e.target.value)}
          required
        />
      </div>
      {status === "error" && <p style={{ color: "crimson" }}>{errorMessage}</p>}
      <button type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Joining..." : "Join"}
      </button>
    </form>
  );
}
