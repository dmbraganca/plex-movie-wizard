import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { supabase } from "../../lib/supabaseClient";

type Submission = {
  id: string;
  user_id: string;
  answers: Record<string, string>;
  photo_urls: string[];
  submitted_at: string;
};

export default function SubmissionDetailPage() {
  const { submissionId } = useParams<{ submissionId: string }>();
  const [submission, setSubmission] = useState<Submission | null>(null);
  const [personName, setPersonName] = useState<string>("");

  useEffect(() => {
    async function load() {
      const { data: submissionRow } = await supabase
        .from("submissions")
        .select("*")
        .eq("id", submissionId)
        .single();
      setSubmission(submissionRow);

      if (submissionRow) {
        const { data: userRow } = await supabase
          .from("users")
          .select("name")
          .eq("id", submissionRow.user_id)
          .single();
        setPersonName(userRow?.name ?? "");
      }
    }
    load();
  }, [submissionId]);

  if (!submission) return <p>Loading...</p>;

  return (
    <div>
      <Link to="/gallery">&larr; Back to gallery</Link>
      <h1>{personName}</h1>
      <p>
        <small>{new Date(submission.submitted_at).toLocaleString()}</small>
      </p>

      {submission.photo_urls.map((url) => (
        <img key={url} src={url} alt={personName} style={{ width: "100%", borderRadius: 8, marginBottom: 12 }} />
      ))}

      {Object.entries(submission.answers).map(([question, answer]) => (
        <div className="card" key={question}>
          <strong>{question}</strong>
          <p>{answer}</p>
        </div>
      ))}
    </div>
  );
}
