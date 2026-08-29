# Family Moments App — Project Proposal
## 1. Summary
A lightweight app that keeps an extended family connected by rotating a simple weekly (or admin-set cadence) prompt through everyone in a WhatsApp group. Each cycle, one family member is picked at random from the pool, asked a couple of short questions, and prompted to share a photo — all through a normal WhatsApp DM conversation. Submissions build into a shared, browsable archive over time.

**Cost target: effectively $0/month.** Achieved by routing the app so that all outbound "your turn" notifications are sent manually by an admin from the free WhatsApp Business app (opening a free 24-hour conversation window), while all actual submissions — text and photos — flow in through the official, free WhatsApp Cloud API webhook.

---
## 2. Goals
- Zero login friction — no app store install required, no password to remember
- No ongoing cost
- Low admin burden after initial setup
- A growing, viewable archive of family moments over time
- Admin controls: cadence, question set, pause/skip a person

---
## 3. How it works (user's perspective)
1. Family members join once via an invite link (name + phone number).
2. On the set cadence, one person is picked from the pool (no repeats until everyone's had a turn).
3. The admin sends that person a WhatsApp message: *"It's your turn this week! Reply with a photo and answer: what made you smile this week?"*
4. The person replies directly in WhatsApp — text and photo(s) — like a normal conversation.
5. The submission is automatically captured, stored, and (optionally) reposted to the family group.
6. Everyone can browse the growing archive in a simple web gallery.

---
## 4. Architecture
```
Weekly cron job (picks next user)
        ↓
Admin notified → sends "your turn" DM manually (free, opens WhatsApp service window)
        ↓
User replies in WhatsApp DM (photo + answers — free, inside the open window)
        ↓
Webhook receives message (always free — inbound is never charged)
        ↓
Backend stores submission (photo, answers, timestamp)
        ↓
Shared archive (viewable gallery for the whole family)
```
The only manual step is the admin's outbound ping — deliberately, since that's what keeps this at zero cost. Everything else is automatic.

---
## 5. Tech stack
| Layer | Choice | Why |
|---|---|---|
| Messaging | WhatsApp Cloud API (direct from Meta, no third-party BSP) | Free test number, no BSP markup, free inbound messages |
| Backend + DB | Supabase (Postgres + Edge Functions) | Free tier covers this scale easily; handles DB, auth, and scheduled functions in one place |
| Scheduling | Supabase scheduled Edge Function (cron) | Runs the weekly/daily pick automatically |
| Admin/archive frontend | Simple React web app (mobile-friendly) | No app store friction; works in any phone browser |
| Photo storage | Cloudflare R2 | 10GB free storage (10x Supabase's own free tier) with zero egress/bandwidth fees — important since the gallery will be browsed repeatedly |
| Image processing | Resize + WebP conversion on upload | Cuts a typical 4MB phone photo to ~600-800KB with no visible quality loss, before it ever reaches storage |

---
## 6. Data model
**users**
`id · name · phone_number · joined_at · active`

**rotation_state**
`id · current_cycle_id · remaining_pool (array) · last_picked_user_id · last_picked_at`

**settings**
`cadence · questions (array) · admin_phone_number`

**submissions**
`id · user_id · cycle_id · answers (jsonb) · photo_urls (array, pointing to Cloudflare R2 objects) · submitted_at`

`phone_number` is the key that ties an inbound WhatsApp message to a known user — no separate login system needed.

---
## 7. Selection logic
A "shuffle bag" approach, so everyone is guaranteed a turn before anyone repeats:
```
on cycle tick:
  if remaining_pool is empty:
    remaining_pool = all active user_ids, shuffled
  picked = remaining_pool.pop()
  save rotation_state
  notify admin: "It's {picked.name}'s turn"
```

---
## 8. Cost breakdown
| Item | Cost |
|---|---|
| WhatsApp Cloud API (direct from Meta) | $0 — no BSP fee |
| Inbound messages (submissions, photos) | $0 — always free |
| Outbound "your turn" notification | $0 — sent manually by admin from the free WhatsApp Business app, opening a free service window |
| Supabase (DB, auth, functions — text data only) | $0 on free tier, essentially indefinitely |
| Cloudflare R2 (photo storage) | $0 on free tier — 10GB storage, no egress fees |
| Frontend hosting (e.g. Vercel/Netlify) | $0 on free tier |
| **Total** | **$0/month** |

See Section 13 for how long the free tiers realistically last before any of this becomes a concern.

---
## 9. Build phases (overview)
**Phase 1 — Foundation**
- Supabase project setup: schema
- Cloudflare R2 bucket setup
- Meta developer account + WhatsApp Cloud API test number
- Webhook endpoint that receives and logs inbound messages/photos

**Phase 2 — Core logic**
- User sign-up flow (invite link → name + phone → added to pool)
- Selection cron job with shuffle-bag logic
- Submission parser: matches inbound sender to a user, compresses and stores photos, stores answers

**Phase 3 — Admin experience**
- Simple admin view: current pick, cadence setting, question editor, pause/skip a user
- Copy-paste-ready "your turn" message so the admin's manual ping takes seconds

**Phase 4 — Family-facing archive**
- Mobile-friendly gallery: browse past submissions by person or date
- Optional: auto-repost each submission back into the WhatsApp group

**Phase 5 — Polish**
- Reminder if someone doesn't respond within X days (admin can re-ping or skip)
- Move to a permanent WhatsApp number (test numbers expire/rotate)

Section 11 below expands each of these phases into concrete, buildable tasks.

---
## 10. Risks & things to watch
| Risk | Mitigation |
|---|---|
| Meta's free test number has limits (25 recipients/day, expires periodically) | Move to a permanent number once the family group is finalized — still free, just requires business verification |
| Someone doesn't respond to their turn | Admin can skip/re-shuffle manually; add an automatic reminder later |
| WhatsApp policy or pricing changes | The architecture is deliberately simple — swapping messaging providers later wouldn't touch the data model or archive |

---
## 11. End-to-end project plan (implementation-ready)
This section is written to be handed directly to a build tool (e.g. Claude Code) with no further clarification needed. It covers accounts to create, exact schema, environment variables, function-by-function specs, frontend routes, and a build order.

### 11.1 Accounts and prerequisites to set up first
| # | Account/resource | What to obtain |
|---|---|---|
| 1 | Meta Developer account (developers.facebook.com) | Create an app → add the WhatsApp product → note the test **phone_number_id**, **whatsapp_business_account_id**, and a generated **access token** (start with the temporary token, move to a permanent System User token before Phase 5) |
| 2 | Supabase account | New project → note the **project URL**, **anon key**, and **service role key** |
| 3 | Cloudflare account | Create an **R2 bucket** → generate an **R2 API token** (S3-compatible access key ID + secret) → note the **account ID**, **bucket name**, and set up a public bucket URL or custom domain for serving images |
| 4 | Vercel or Netlify account | For hosting the frontend (free tier) |
| 5 | A phone number for the admin | The number that will send the manual weekly "your turn" ping |

No domain purchase is required — Supabase Edge Functions and Vercel/Netlify both provide public HTTPS URLs out of the box, which is what the WhatsApp webhook needs.

### 11.2 Repository structure
```
family-moments/
├── supabase/
│   ├── migrations/
│   │   └── 0001_init.sql
│   └── functions/
│       ├── whatsapp-webhook/
│       │   └── index.ts
│       ├── select-next-user/
│       │   └── index.ts
│       └── send-reminder/
│           └── index.ts
├── web/
│   ├── src/
│   │   ├── pages/
│   │   │   ├── join.tsx
│   │   │   ├── admin.tsx
│   │   │   ├── gallery.tsx
│   │   │   └── gallery/[submissionId].tsx
│   │   └── lib/
│   │       └── supabaseClient.ts
│   └── package.json
├── docs/
│   └── family_moments_app_proposal.md   (this document)
└── README.md
```

### 11.3 Environment variables
Set these as Supabase Edge Function secrets and, where applicable, in the frontend's `.env`:
| Variable | Used by | Notes |
|---|---|---|
| `WHATSAPP_TOKEN` | webhook, select-next-user | Meta access token |
| `WHATSAPP_PHONE_NUMBER_ID` | webhook, select-next-user | From Meta app dashboard |
| `WHATSAPP_VERIFY_TOKEN` | webhook | Arbitrary string you choose; used in the webhook verification handshake |
| `ADMIN_PHONE_NUMBER` | select-next-user | E.164 format, e.g. `+15551234567` |
| `R2_ACCOUNT_ID` | webhook | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | webhook | R2 API token key |
| `R2_SECRET_ACCESS_KEY` | webhook | R2 API token secret |
| `R2_BUCKET_NAME` | webhook | e.g. `family-moments-photos` |
| `R2_PUBLIC_URL` | webhook, frontend | Public base URL for serving stored images |
| `SUPABASE_URL` | all functions, frontend | Project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Edge Functions only | Never exposed to frontend |
| `SUPABASE_ANON_KEY` | frontend | Safe for client-side use |

### 11.4 Database schema (full SQL)
```sql
-- users
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone_number text not null unique, -- E.164 format, e.g. +15551234567
  joined_at timestamptz not null default now(),
  active boolean not null default true
);
-- rotation_state (single row tracking the shuffle-bag pool)
create table rotation_state (
  id int primary key default 1 check (id = 1),
  current_cycle_id uuid not null default gen_random_uuid(),
  remaining_pool uuid[] not null default '{}',
  last_picked_user_id uuid references users(id),
  last_picked_at timestamptz
);
insert into rotation_state (id) values (1);
-- settings (single row of admin-configurable options)
create table settings (
  id int primary key default 1 check (id = 1),
  cadence text not null default 'weekly', -- 'daily' | 'weekly' | a cron expression
  questions text[] not null default array['What made you smile this week?'],
  admin_phone_number text not null
);
-- submissions
create table submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id),
  cycle_id uuid not null,
  answers jsonb not null default '{}',
  photo_urls text[] not null default '{}',
  submitted_at timestamptz not null default now()
);
create index submissions_user_id_idx on submissions (user_id);
create index submissions_submitted_at_idx on submissions (submitted_at desc);
```

### 11.5 WhatsApp Cloud API webhook — setup and payload notes
1. In the Meta app dashboard, set the webhook callback URL to the deployed `whatsapp-webhook` Edge Function URL, and set the verify token to match `WHATSAPP_VERIFY_TOKEN`.
2. Meta sends a **GET** request to verify the endpoint on setup: the function must read `hub.challenge` from the query string and echo it back as plain text if `hub.verify_token` matches.
3. Subscribe the app to the `messages` webhook field.
4. Inbound **POST** payloads contain the sender's WhatsApp number under `entry[0].changes[0].value.messages[0].from` — this is the join key against `users.phone_number`.
5. Text messages carry the body under `messages[0].text.body`.
6. Image messages carry only a **media ID** (`messages[0].image.id`) — the actual image bytes require a follow-up authenticated `GET` to `https://graph.facebook.com/v20.0/{media_id}` to get a temporary download URL, then a second fetch of that URL. Budget for two extra HTTP calls per photo.

### 11.6 Edge Functions — specs
**`whatsapp-webhook`** (HTTP-triggered)
- `GET`: verification handshake (see 11.5, step 2).
- `POST`:
  1. Parse payload, extract sender phone number and message content.
  2. Look up `users` by `phone_number`. If no match, ignore (or log) the message.
  3. If the message contains an image: fetch media via the two-step Graph API call, resize to max 1600px, convert to WebP, upload to the R2 bucket via the S3-compatible API, get the public URL.
  4. If the message contains text: treat as an answer to the current open question for that user's active submission (track "which question is next" per in-progress submission, e.g. in a lightweight in-memory or DB-tracked state keyed by `user_id` + `cycle_id`).
  5. Once all configured questions are answered and at least one photo is received, insert/update the row in `submissions`.
  6. Optionally, send a WhatsApp confirmation reply ("Got it, thanks!") — this is free since it's a reply inside the open service window.

**`select-next-user`** (cron-triggered, per `settings.cadence`)
1. Read `settings` and `rotation_state`.
2. If `remaining_pool` is empty, refill with all `active` user IDs, shuffled.
3. Pop one user ID, update `rotation_state.last_picked_user_id`, `last_picked_at`, and save the shrunk pool.
4. Send a WhatsApp message to `admin_phone_number` with a copy-paste-ready line: `"It's {name}'s turn! Message: '{first configured question}, and send a photo!'"` — this keeps the admin's manual ping to one tap.

**`send-reminder`** (cron-triggered, Phase 5 only)
1. Check if the currently picked user has an incomplete submission after N days (configurable).
2. If so, notify the admin so they can re-ping or skip to the next person.

### 11.7 Frontend routes
| Route | Purpose |
|---|---|
| `/join` | Sign-up form: name + phone number → inserts into `users` |
| `/admin` | Dashboard: current pick, cadence setting, question editor, pause/skip a user, copy-paste "your turn" message |
| `/gallery` | Browsable archive: grid of submissions, filterable by person or date |
| `/gallery/[submissionId]` | Single submission detail view: full-size photo(s) and answers |

### 11.8 End-to-end test checklist
1. Webhook verification handshake succeeds when configured in the Meta dashboard.
2. Sending a plain text message from a test WhatsApp number reaches the webhook and is logged.
3. Sending a photo from a test number is fetched, compressed, uploaded to R2, and the resulting public URL loads in a browser.
4. A full submission cycle (question → answer → question → answer → photo) correctly assembles one row in `submissions`.
5. `select-next-user` correctly avoids repeating a person until the full pool has cycled once.
6. The admin dashboard reflects the current pick and lets cadence/questions be edited.
7. The gallery renders stored submissions and images load from the R2 public URL.
8. A message from an unrecognized phone number is safely ignored (no crash, no orphaned data).

### 11.9 Deployment order
1. Run the SQL migration against the Supabase project.
2. Deploy the three Edge Functions with their secrets configured.
3. Register and verify the webhook URL in the Meta app dashboard; subscribe to `messages`.
4. Deploy the frontend to Vercel/Netlify with `SUPABASE_URL` and `SUPABASE_ANON_KEY` set.
5. Send a test WhatsApp message end-to-end (test checklist above) before inviting the actual family group.
6. Once verified, invite family members via the `/join` link and set the real cadence in `/admin`.

### 11.10 Post-launch operational notes
- Move from Meta's temporary test token to a permanent System User token before the 24-hour temporary token expires.
- Move from the test phone number to a verified permanent number before Phase 5, since test numbers are capped at 25 recipients/day and can expire.
- Periodically glance at Supabase and Cloudflare dashboards (a minute a month, if that) — see Section 13 for why this isn't expected to matter for years.

---
## 12. Storage runway — how long before deletion is necessary
Two things determine this: whether photos are compressed before storage, and which backend holds them.

A typical phone photo is 3-5MB uncompressed. Resizing to ~1600px and converting to WebP cuts that to roughly 600-800KB with no visible quality loss on a phone screen — an 80%+ reduction, for a few lines of code in the upload handler (already specified in Section 11.6).

| Setup | Cadence | Runway before free tier fills |
|---|---|---|
| Supabase Storage (1GB), uncompressed | Daily | ~4 months |
| Supabase Storage (1GB), uncompressed | Weekly | ~2.5 years |
| Supabase Storage (1GB), compressed | Weekly | ~14 years |
| Cloudflare R2 (10GB), uncompressed | Daily | ~3.5 years |
| Cloudflare R2 (10GB), compressed | Weekly | ~140 years |

The combination this proposal uses — R2 plus compression — puts storage well outside any timescale worth planning around. The only remaining thing worth a glance down the road is R2's request-count limits (1M writes/month, 10M reads/month), but a family submitting a few times a week and browsing casually won't come close.

If the family ever does approach a limit (e.g. a much larger extended family, or a switch to daily cadence with high photo counts), the fix is simple and doesn't touch the app's architecture: move older submissions to R2's Infrequent Access tier, which costs a fraction of a cent per GB and keeps them available, just slightly slower to load.

---
## 13. Next step
Start with Phase 1 (Section 11.1–11.4): create the accounts, run the database migration, and get the WhatsApp webhook verification handshake working end-to-end. That proves out the trickiest integration point before building anything else on top of it.
