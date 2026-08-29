# Family Moments

A lightweight app that rotates a weekly prompt through an extended family
over WhatsApp. Each cycle, one person is picked at random, asked a couple
of short questions, and prompted for a photo — all inside a normal
WhatsApp DM. Submissions build into a shared, browsable archive.

Full design and rationale: [`docs/family_moments_app_proposal.md`](docs/family_moments_app_proposal.md).

**Cost target: $0/month.** The only manual step is the admin sending the
"your turn" ping from the free WhatsApp Business app (which opens a free
24-hour service window); everything else — inbound messages, photo
storage, the database, scheduling, and the frontend — runs on free tiers.

## Repository structure

```
supabase/
  migrations/        SQL schema (run against your Supabase project)
  functions/
    whatsapp-webhook/   Receives inbound WhatsApp messages, assembles submissions
    select-next-user/   Cron: shuffle-bag pick + admin notification
    send-reminder/       Cron: nudges the admin if a pick hasn't submitted
    _shared/             WhatsApp Cloud API, R2 upload, and image-compression helpers
web/                 React (Vite) frontend: /join, /admin, /gallery, /gallery/:id
docs/                Full project proposal
```

## Prerequisites

1. **Meta Developer account** — create an app, add the WhatsApp product,
   note the test `phone_number_id`, `whatsapp_business_account_id`, and an
   access token.
2. **Supabase project** — note the project URL, anon key, and service role key.
3. **Cloudflare account** — create an R2 bucket, generate an S3-compatible
   API token, and expose the bucket publicly (or via a custom domain) for
   serving images.
4. **Vercel or Netlify account** — for hosting the frontend.
5. **A phone number for the admin** — sends the manual weekly "your turn" ping.

See section 11.1 of the proposal for details on obtaining each credential.

## Setup

### 1. Database

Run the migration against your Supabase project:

```sh
supabase link --project-ref <your-project-ref>
supabase db push
```

This creates `users`, `rotation_state`, `settings`, `submissions`, and
`in_progress_submissions`, with RLS policies allowing the frontend to read
public data (and write to `users`/`settings` for the `/join` and `/admin`
pages — the app has no login system by design, so `/admin` is protected
only by not sharing its URL).

After running the migration, seed your `settings` row with a real admin
number, since it has no default:

```sql
update settings set admin_phone_number = '+15551234567' where id = 1;
```

### 2. Edge Functions

Copy `supabase/functions/.env.example` to `.env`, fill in every value, then
push it as secrets and deploy:

```sh
supabase secrets set --env-file supabase/functions/.env
supabase functions deploy whatsapp-webhook --no-verify-jwt
supabase functions deploy select-next-user
supabase functions deploy send-reminder
```

`whatsapp-webhook` is deployed with `--no-verify-jwt` since Meta calls it
directly, without a Supabase auth token.

### 3. WhatsApp webhook registration

In the Meta app dashboard, set the webhook callback URL to your deployed
`whatsapp-webhook` function URL and the verify token to match
`WHATSAPP_VERIFY_TOKEN`. Subscribe the app to the `messages` field.

### 4. Scheduling

`select-next-user` and `send-reminder` are plain HTTP-triggered functions —
schedule them from the Supabase dashboard's **Cron Jobs** page (or via
`pg_cron` + `pg_net` calling the function URL with the service role key in
the `Authorization` header). Cadence for `select-next-user` should match
`settings.cadence`; a daily check is a reasonable default for `send-reminder`.

### 5. Frontend

```sh
cd web
cp .env.example .env   # fill in VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY
npm install
npm run dev             # local dev
npm run build            # production build, deploy the dist/ folder to Vercel/Netlify
```

## Testing end-to-end

See section 11.8 of the proposal for the full checklist: webhook
verification, a plain-text message, a photo upload, a complete
question-answer-photo cycle, shuffle-bag fairness, the admin dashboard, the
gallery, and safely ignoring unrecognized senders.

## Post-launch

- Swap Meta's temporary access token for a permanent System User token.
- Move off the test WhatsApp number (capped at 25 recipients/day) once the
  family group is finalized.
