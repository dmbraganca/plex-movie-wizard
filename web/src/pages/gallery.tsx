import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";

type Submission = {
  id: string;
  user_id: string;
  photo_urls: string[];
  submitted_at: string;
};

type UserRow = { id: string; name: string };

export default function GalleryPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [personFilter, setPersonFilter] = useState<string>("all");

  useEffect(() => {
    async function load() {
      const [{ data: submissionRows }, { data: userRows }] = await Promise.all([
        supabase
          .from("submissions")
          .select("id, user_id, photo_urls, submitted_at")
          .order("submitted_at", { ascending: false }),
        supabase.from("users").select("id, name"),
      ]);
      setSubmissions(submissionRows ?? []);
      setUsers(userRows ?? []);
    }
    load();
  }, []);

  const usersById = useMemo(() => new Map(users.map((u) => [u.id, u.name])), [users]);

  const filtered =
    personFilter === "all" ? submissions : submissions.filter((s) => s.user_id === personFilter);

  return (
    <div>
      <h1>Family Moments</h1>
      <div className="field">
        <label htmlFor="personFilter">Filter by person</label>
        <select id="personFilter" value={personFilter} onChange={(e) => setPersonFilter(e.target.value)}>
          <option value="all">Everyone</option>
          {users.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name}
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 && <p>No submissions yet — check back after this cycle's turn!</p>}

      <div className="gallery-grid">
        {filtered.map((s) => (
          <Link key={s.id} to={`/gallery/${s.id}`}>
            <img src={s.photo_urls[0]} alt={usersById.get(s.user_id) ?? "Family moment"} />
          </Link>
        ))}
      </div>
    </div>
  );
}
