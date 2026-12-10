# Business Development Ninja

A research-and-outreach assistant. It asks what it needs, proposes a plan for your
approval, executes it with tools (web and Apollo research, entity storage, drafting,
email sending), and learns your preferences over time.

The assistant is deliberately domain-agnostic — sales outreach is the first use case,
not the only one. The domain lives in your profile and in learned memories, not in the
schema or the prompt.

Stack: Next.js 16 (App Router) + React 19 + TypeScript, Vercel AI SDK v6 with Gemini or Claude (switchable),
PostgreSQL + Drizzle ORM, Tailwind v4 + shadcn/ui, nodemailer / Gmail API for sending.

---

## 1. Prerequisites

| Requirement | Notes |
| --- | --- |
| Node.js 20.9+ | `node --env-file` is used by the db scripts; Node 20+ is required |
| PostgreSQL 14+ | Any Postgres works — local, RDS, Neon, Supabase, Railway |
| A Gemini API key **or** a Claude API key | Gemini free tier is enough to start: https://aistudio.google.com/apikey. Claude needs prepaid API credit from https://console.anthropic.com (a claude.ai subscription does not include API access). Only the provider you select needs a key |

Everything else (web search, Apollo, email sending, Google sign-in) is optional and
degrades cleanly — see [What each variable does](#3-what-each-variable-does).

---

## 2. Quick start (local)

```bash
git clone <repo-url> sales-ai
cd sales-ai
npm install

cp .env.example .env.local

# Required values
openssl rand -base64 32          # paste the output into AUTH_SECRET in .env.local
createdb sales_ai                # or point DATABASE_URL at an existing database

npm run db:migrate               # create the tables
npm run check:model              # confirm GEMINI_MODEL exists on the live API
npm run dev
```

Then open http://localhost:3000, sign up at `/signup`, and fill in the profile the app
asks for. The assistant reads that profile on every request, so it will not let you into
the chat until the four required fields are filled.

`.env.local` must exist for the `db:*` and `check:model` scripts — they load it with
`node --env-file`.

---

## 3. What each variable does

Copy `.env.example` to `.env.local` (local) or paste the same keys into your host's
environment settings (production).

### Required — the app will not start without these

| Variable | Value | Notes |
| --- | --- | --- |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Gemini API key | https://aistudio.google.com/apikey. Required when `MODEL_PROVIDER` is `google` (the default) |
| `ANTHROPIC_API_KEY` | Claude API key | https://console.anthropic.com/settings/keys. Required when `MODEL_PROVIDER=anthropic` |
| `DATABASE_URL` | `postgresql://user:pass@host:5432/sales_ai` | Add `?sslmode=require` for most hosted Postgres |
| `AUTH_SECRET` | `openssl rand -base64 32` | Pepper for session tokens. Rotating it signs **everyone** out — that is the intended emergency lever |

### Strongly recommended

| Variable | Default | Notes |
| --- | --- | --- |
| `MODEL_PROVIDER` | `google` | `google` (Gemini) or `anthropic` (Claude). Switches every model call; restart the app (recreate the container on a server) after changing it. An invalid value is reported as a setup error in the chat response |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Used when `MODEL_PROVIDER=google`. Model ids change between releases. Always confirm with `npm run check:model` rather than assuming |
| `ANTHROPIC_MODEL` | `claude-haiku-5-5` | Used when `MODEL_PROVIDER=anthropic`. Confirm with `npm run check:model` |
| `APP_URL` | `http://localhost:3000` | Your public origin. Used to build the OAuth redirect URIs when they are not set explicitly. **Set this in production** |

### Optional — each one unlocks a capability

| Variable | Effect when missing |
| --- | --- |
| `SEARCH_API_KEY` (Serper.dev) | `searchWeb` returns a setup message and the assistant says it cannot research |
| `APOLLO_API_KEY` | The `searchApollo` and `enrichContact` tools are not registered at all; the assistant falls back to web research |
| `ROKET_REACH_API_KEY` (also accepted as `ROCKETREACH_API_KEY`) | The `searchRocketReach` and `enrichContact` tools are not registered at all, and the result table's **View** button (which looks a person up on RocketReach) fails; the assistant falls back to web research. Search and lookup allowances depend on your RocketReach plan; the app reads the live numbers from RocketReach's `/account` and stops cleanly at zero. A View click spends one lookup the first time, then is served from the database |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | SMTP is treated as unconfigured (**all three** are required); `EMAIL_TRANSPORT=auto` falls through to Gmail |
| `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET` | The "Connect Google" button and the "Continue with Google" sign-in button are both hidden. Email/password sign-in still works |
| `SEND_EMAIL` | Treated as `none` — drafts only, nothing is delivered |

### Email configuration

```
EMAIL_TRANSPORT=auto        # auto | smtp | gmail
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=you@example.com
SMTP_PASS=<app password>
SMTP_FROM=                  # optional, defaults to SMTP_USER
SMTP_SECURE=false           # implicit TLS is assumed on port 465 regardless
```

`auto` prefers SMTP because it needs no interactive consent, then falls back to a
connected Google account. For local work SMTP is the quicker path: with a Gmail account
use `smtp.gmail.com:587` and an **App Password** (not the account password), which
requires 2-Step Verification on the account.

### The outbound guard — read this before deploying

`SEND_EMAIL` guards every outbound message and is enforced in exactly one place
(`lib/mailer.ts`, above both transports):

| Value | Behaviour |
| --- | --- |
| `none` | **Default.** Draft and log only. Nothing is delivered. Also the fallback for a missing or invalid value |
| `test` | Every recipient is rewritten to `TEST_EMAIL_RECIPIENT`; the real address is kept in the subject prefix and in `outreach.metadata` |
| `send` | Real recipients. Only set this when you mean it |

`TEST_EMAIL_RECIPIENT` must be set whenever `SEND_EMAIL=test`.

---

## 4. Database setup

The schema lives in [src/db/schema.ts](src/db/schema.ts) and migrations are generated
into [drizzle/](drizzle/) and committed. You do not write SQL by hand.

```bash
npm run db:migrate     # apply pending migrations (run this on every deploy)
                        # (migration 0004 adds entities.contact_details and contact_fetched_at for the View button)
npm run db:generate    # regenerate a migration after editing src/db/schema.ts
npm run db:studio      # browse the data in Drizzle Studio
```

Tables created: `users`, `sessions`, `oauth_accounts`, `conversations`, `messages`,
`user_profile`, `memories`, `entities`, `entity_lists`, `entity_list_items`, `outreach`,
`plans`.

**Local**

```bash
createdb sales_ai
# DATABASE_URL=postgresql://localhost:5432/sales_ai
npm run db:migrate
```

**Hosted Postgres (Neon / Supabase / RDS / Railway)**

Create the database, copy its connection string into `DATABASE_URL`, and append
`?sslmode=require` if the provider requires TLS (most managed providers do). Then run
the migration against it once, before the first deploy:

```bash
DATABASE_URL='postgresql://...?sslmode=require' \
  npx drizzle-kit migrate
```

Note the `npm run db:migrate` script uses `node --env-file=.env.local`, which is a local
convenience. In CI or on a server, call `npx drizzle-kit migrate` directly with
`DATABASE_URL` in the environment, as above.

### One-off cleanup for databases created before the assistant-reply fix

Any database written to before that fix contains a single stray `messages` row with an
empty id — the one assistant reply that got through before the primary key started
swallowing the rest. Delete it once per database (local and server); it is data, not
schema, so there is no migration for it:

```bash
psql "$DATABASE_URL" -c "delete from messages where id = '';"
```

A fresh database created after the fix has no such row and can skip this.

The Postgres client is pooled at `max: 10` connections
([src/db/index.ts](src/db/index.ts)). If you deploy to a serverless platform, put a
pooler in front of the database (Neon's pooled endpoint, Supabase's pgBouncer port, or
RDS Proxy) — otherwise concurrent lambdas will exhaust the connection limit.

---

## 5. Google OAuth setup (optional)

One OAuth client serves two deliberately separate flows:

- **Sign in with Google** — scopes `openid email profile`, callback
  `/api/auth/google/callback`
- **Connect Google for sending** — scope `gmail.send`, callback
  `/api/integrations/google/callback`

Keeping them apart means signing in never asks for mailbox access, and offering a login
button does not block you on Google's verification review of a restricted scope.

1. Go to https://console.cloud.google.com → APIs & Services → Credentials.
2. Create an **OAuth client ID** of type *Web application*.
3. Register **both** redirect URIs:
   - `https://your-domain.com/api/auth/google/callback`
   - `https://your-domain.com/api/integrations/google/callback`
4. Enable the **Gmail API** for the project if you want the sending flow.
5. Put the client id and secret into `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET`, and set
   `GOOGLE_LOGIN_REDIRECT_URI` and `GOOGLE_OAUTH_REDIRECT_URI` to the two URLs above.

If those two redirect variables are left blank they are derived from `APP_URL`, so
setting `APP_URL` correctly is usually enough.

Using `gmail.send` beyond your own test users requires Google's OAuth verification.
Until then, add the intended accounts as **test users** on the consent screen.

---

## 6. Deployment

The app is a standard Next.js 16 server application. Nothing in the code assumes a
particular host, but it **must run on a Node.js runtime** — API routes declare
`runtime = "nodejs"` because the Postgres driver needs Node APIs, and the chat route
declares `maxDuration = 300` because a research-and-send turn can run long.

### 6.1 Build and run anywhere (VM, container, Render, Fly, Railway)

```bash
npm ci
npm run build
npm run start          # serves on $PORT, default 3000
```

Put a reverse proxy (nginx, Caddy, the platform's own) in front for TLS. Set every
variable from section 3 in the process environment — `.env.local` is not committed and
should not be shipped.

Deploy checklist for every release:

1. Set/refresh environment variables on the host.
2. Run `npx drizzle-kit migrate` against the production `DATABASE_URL`.
3. `npm run build && npm run start` (or redeploy the image).

> A Docker Compose + `scp` alternative (image built on a Mac for amd64, deployed to
> `pa-ai.kishul.com`) is written step by step in [DOKER.md](DOKER.md).

### 6.2 Podman on a Linux server (pa.kishul.com)

This is the deployment this repo is set up for: the image is **built on the server**, runs
rootless on `127.0.0.1:3001`, uses the **Postgres already installed on that host**, and
nginx terminates TLS for `pa.kishul.com` and reverse-proxies to it.

Two files in the repo support it:

| File | Purpose |
| --- | --- |
| [Dockerfile](Dockerfile) | Multi-stage build. Podman reads `Dockerfile` natively — no flag needed. The `runner` target is the app; the `migrator` target runs Drizzle migrations |
| [deploy/sales-ai.container](deploy/sales-ai.container) | systemd quadlet unit, installed under the deploy user |

Building on the server means no cross-architecture build, no registry, and no
`podman save` / `scp` of a large tar for every release.

**Why one container and not a pod.** With Postgres on the host there is exactly one
container to run, and a pod would add an infra layer without adding anything. If Postgres
ever moves into a pod alongside the app, neither the Dockerfile nor the quadlet has to
change — only the networking lines below.

#### 1. Server prerequisites

```bash
sudo dnf install -y podman nginx postgresql-server    # or: apt install podman nginx postgresql
podman --version                                      # 4.4+ is required for quadlet

sudo loginctl enable-linger deploy                    # so the rootless unit survives logout
```

Do the rest as the non-root deploy user (`deploy` below). Nothing here needs root except
the nginx config, the certbot run, and creating `/etc/sales-ai`.

#### 2. Get the code

```bash
sudo mkdir -p /var/www/pa.kishul.com
sudo chown deploy:deploy /var/www/pa.kishul.com
git clone <repo-url> /var/www/pa.kishul.com
cd /var/www/pa.kishul.com
```

#### 3. Create the database on the host Postgres

```bash
sudo -u postgres createuser --pwprompt salesai
sudo -u postgres createdb --owner=salesai sales_ai
```

#### 4. Write the environment file

The container never reads `.env.local`; it is given `/etc/sales-ai/env`, which is a plain
`KEY=value` file (no `export`, no quotes around values — systemd does not strip them).

```bash
sudo install -d -o deploy -g deploy -m 700 /etc/sales-ai
sudo install -o deploy -g deploy -m 600 /dev/null /etc/sales-ai/env
```

Fill it with every variable from [section 3](#3-what-each-variable-does). The
production-specific values:

```
DATABASE_URL=postgresql://salesai:<password>@host.containers.internal:5432/sales_ai
APP_URL=https://pa.kishul.com
AUTH_SECRET=<openssl rand -base64 32>
MODEL_PROVIDER=google            # or anthropic
GOOGLE_GENERATIVE_AI_API_KEY=...  # needed for google
ANTHROPIC_API_KEY=...             # needed for anthropic
GOOGLE_LOGIN_REDIRECT_URI=https://pa.kishul.com/api/auth/google/callback
GOOGLE_OAUTH_REDIRECT_URI=https://pa.kishul.com/api/integrations/google/callback
SEND_EMAIL=none
```

Leave `SEND_EMAIL=none` until you actually mean to deliver mail to real people — see
[the outbound guard](#the-outbound-guard--read-this-before-deploying).

**Reaching the host Postgres.** There are two ways, and the `DATABASE_URL` host differs:

- **Bridged** (what the shipped quadlet does): `host.containers.internal:5432`. Postgres
  must accept connections from the podman bridge — set `listen_addresses = '*'` in
  `postgresql.conf` and add `host sales_ai salesai 10.88.0.0/16 scram-sha-256` to
  `pg_hba.conf`, then `sudo systemctl restart postgresql`.
- **Host network** (simplest): uncomment `Network=host` in the quadlet, comment out
  `PublishPort`, and use `127.0.0.1:5432` in `DATABASE_URL`. No Postgres change at all.
  The app then binds the host's port 3001 itself.

#### 5. Build the images

```bash
cd /var/www/pa.kishul.com
podman build -t sales-ai:latest .
podman build --target migrator -t sales-ai-migrate:latest .
```

Neither build needs an API key, a database, or any environment file — `lib/model.ts` builds
the model provider lazily and `src/db/index.ts` opens the Postgres pool on first use, both
so `next build` runs on a bare machine.

`next build` needs roughly **4 GB of RAM**; on a 2 GB server it is killed by the OOM killer
partway through with a bare `signal SIGKILL`. Add swap first if the box is small.

#### 6. Run the migrations

```bash
podman run --rm --network=host --env-file=/etc/sales-ai/env sales-ai-migrate:latest
```

`--network=host` is used here regardless of which networking option you chose above, so the
one-off migration always reaches Postgres on loopback. If your `DATABASE_URL` points at
`host.containers.internal`, override it for this command:

```bash
podman run --rm --network=host --env-file=/etc/sales-ai/env \
  -e DATABASE_URL='postgresql://salesai:<password>@127.0.0.1:5432/sales_ai' \
  sales-ai-migrate:latest
```

This container carries drizzle-kit, so the server needs no Node.js installed.

#### 7. Install and start the service

```bash
mkdir -p ~/.config/containers/systemd
cp deploy/sales-ai.container ~/.config/containers/systemd/
systemctl --user daemon-reload
systemctl --user start sales-ai

systemctl --user status sales-ai
journalctl --user -u sales-ai -f
curl -I http://127.0.0.1:3001          # expect 200 or 307
```

Quadlet units are generated at `daemon-reload` time, so there is no `systemctl enable` —
the `[Install] WantedBy=default.target` line in the unit already handles start-on-boot,
which is what linger makes effective.

#### 8. nginx and TLS

`/etc/nginx/conf.d/pa.kishul.com.conf`:

```nginx
server {
    listen 80;
    server_name pa.kishul.com;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_http_version 1.1;

        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade           $http_upgrade;
        proxy_set_header Connection        "upgrade";

        # Not optional. Without this the streamed reply arrives in one lump.
        proxy_buffering off;

        # Matches the chat route's maxDuration = 300. nginx's 60s default
        # returns 504 in the middle of a long research-and-send turn.
        proxy_read_timeout 300s;
        proxy_send_timeout 300s;
    }
}
```

```bash
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d pa.kishul.com
```

certbot rewrites this block for port 443 and keeps the proxy settings, so both lines above
survive. Finally, register the two `https://pa.kishul.com/...` redirect URIs in the Google
console ([section 5](#5-google-oauth-setup-optional)).

#### 9. Redeploy on every release

```bash
cd /var/www/pa.kishul.com
git pull
podman build -t sales-ai:latest .
podman build --target migrator -t sales-ai-migrate:latest .
podman run --rm --network=host --env-file=/etc/sales-ai/env sales-ai-migrate:latest
systemctl --user restart sales-ai
```

Signed-in users stay signed in across a restart — sessions are database rows, not process
state. Occasionally reclaim disk with `podman image prune -f`.

### 6.3 Vercel

1. Import the repository; the framework preset is detected automatically.
2. Add every variable from section 3 under Project Settings → Environment Variables.
3. Point `DATABASE_URL` at a **pooled** connection string.
4. Run the migration yourself before the first deploy (see section 4) — the build does
   not run migrations.
5. Set `APP_URL` to the production domain and register that domain's two redirect URIs
   in the Google console.

Note that `maxDuration = 300` on the chat route exceeds the Hobby plan's function
timeout. A long research-and-send turn will be cut off there; Pro or a always-on Node
host avoids that.

---

## 7. Data you need to feed in, in order

1. **Environment** — the three required variables, plus whichever optional capabilities
   you want (section 3).
2. **Database** — run the migrations (section 4). No seed data is required; the app
   creates everything else as you use it.
3. **An account** — sign up at `/signup` with email and password, or with Google if the
   OAuth client is configured.
4. **The profile gate** — a new account is redirected to `/onboarding` and cannot use
   the assistant until these four fields are filled: **name, role, company, sending
   email** (`REQUIRED_PROFILE_FIELDS` in [src/lib/types.ts](src/lib/types.ts)). The
   sending email is the identity outbound mail is sent as.
5. **Optional: connect Google** in Settings if you want to send through Gmail rather
   than SMTP.
6. **Everything else is learned.** Domain knowledge — who you target, what your product
   is, tone, sequence preferences — is not configuration. Tell the assistant in chat and
   it stores it as a memory, which you can review and delete under Settings → Memories.

---

## 8. Operating notes

- **Approval is enforced in the database, not the prompt.** Tools that spend credits or
  contact a person (`enrichContact`, `sendEmail`) check for an approved `plans` row
  first. The model cannot self-approve.
- **Sessions are opaque database rows.** Only `sha256(token + AUTH_SECRET)` is stored, so
  a leaked `sessions` table cannot be replayed. Rotating `AUTH_SECRET` invalidates every
  session at once.
- **Expired `sessions` rows are never swept.** Add a periodic
  `DELETE FROM sessions WHERE expires_at < now()` until a worker exists.
- **Batch caps.** Tool batch sizes are clamped (default 10, max 25), which is what keeps
  a turn inside `maxDuration`.

### Known limitations before a public launch

- No email verification, no password reset, and **no rate limiting on
  `/api/auth/signin`** — rate limiting is the first thing to add before exposing this
  publicly.
- Long-running work (outreach sequences, scheduled sends, bulk enrichment) still runs
  inside the request handler. A separate worker process (pg-boss on the same Postgres)
  is the planned fix.
- Assistant replies are not yet persisted; reloading a thread shows only what you typed.
- Rows written before accounts existed carry `user_id = 'local-user'` and are invisible
  to real accounts. Delete them before adding foreign keys to `users.id`.
- `.env.example` previously contained a live `GOOGLE_GENERATIVE_AI_API_KEY`. It has been
  replaced with a placeholder, but **that key was committed and should be rotated** at
  https://aistudio.google.com/apikey.

---

## 9. Troubleshooting

| Symptom | Cause |
| --- | --- |
| `Missing required environment variable X` | Copy `.env.example` to `.env.local` and fill it in; in production set it on the host |
| `npm run db:migrate` cannot find the env file | The script reads `.env.local`. On a server use `DATABASE_URL=... npx drizzle-kit migrate` instead |
| Model errors on every chat turn | Run `npm run check:model` — the `GEMINI_MODEL` / `ANTHROPIC_MODEL` id is probably retired, or the key for the active `MODEL_PROVIDER` is missing |
| Google button missing on the login page | `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET` are not set |
| `redirect_uri_mismatch` | The callback URL is not registered in the Google console, or `APP_URL` does not match the deployed domain |
| Emails drafted but never delivered | `SEND_EMAIL` is `none` (the default), or it holds an invalid value and fell back to `none` |
| Postgres "too many connections" on serverless | Use a pooled connection string (section 4) |
| Assistant says it cannot research | `SEARCH_API_KEY` is not set |
| Container runs but nginx returns 502 | The app is bound to the wrong interface or port. `HOSTNAME=0.0.0.0` and `PORT=3001` must both be in effect (they are set in the Dockerfile; an entry in `/etc/sales-ai/env` overrides them) |
| `ECONNREFUSED ...:5432` from the container | Bridged networking without the Postgres side done: set `listen_addresses` and add the `10.88.0.0/16` line to `pg_hba.conf`, or switch the quadlet to `Network=host` (section 6.2 step 4) |
| Replies appear all at once instead of streaming | `proxy_buffering off` is missing from the nginx location block |
| The service dies when you log out of SSH | `loginctl enable-linger <deploy-user>` was not run |
| `podman build` fails with `signal SIGKILL` | Out of memory. `next build` needs about 4 GB; add swap or build on a larger box |

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run db:generate` | Generate a migration from `src/db/schema.ts` |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Drizzle Studio |
| `npm run check:model` | Verify the active provider's model id (`GEMINI_MODEL` or `ANTHROPIC_MODEL`) against its live models endpoint |

Architecture, conventions, and the reasoning behind the design decisions are documented
in [CLAUDE.md](CLAUDE.md).
