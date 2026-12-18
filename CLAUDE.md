## Claude Instructions

- While planning, use AskUserQuestions tool and Ask me any questions and decisions related to trade-offs, architecture, UI etc
- Every time any plans are executed, make sure that at the end, CLAUDE.md is updated about the same
- Do not use emojis in comments.

---

## Project: Business Development Ninja

A research-and-outreach assistant, built step by step.

The product name is **Business Development Ninja** (renamed from "Personal Assistant AI" /
"Sales AI"). It appears in the page title (`app/layout.tsx`), the auth and chat headers,
the README title, the base prompt, and the web-fetch User-Agent. Infrastructure
identifiers deliberately keep `sales-ai` / `sales_ai` — container, pod, image and volume
names, server paths, the database and its user, and the npm package name — because
renaming them would break the running deployments. Change those only as a planned
migration.

- **Step 1 (done)** — an AI chat screen on Gemini Flash Lite.
- **Step 2 (done)** — the orchestrator: a personal assistant that asks what it needs,
  proposes a plan for approval, executes it with tools (web/Apollo research, entity
  storage, drafting, Gmail sending), suggests the next step, and learns the user's
  preferences over time.
- **Result counts (done)** — the user chooses how many results a search returns
  (20, 30, ... 100) instead of a fixed cap.
- **Export (done)** — found results download as Excel or CSV from chips on the result table.
- **Apollo (disabled for now)** — the `searchApollo` and `enrichContact` tool block and its import in `lib/tools/index.ts` are commented out; `lib/tools/apollo.ts` is kept but unused. The prompt therefore says Apollo is not connected and the assistant uses web research only. Uncomment the block and import to restore.
- **RocketReach (done)** — `lib/tools/rocketreach.ts`, registered in `lib/tools/index.ts` only when the key exists. Two tools: `searchRocketReach` (people via `POST /person/search`, organisations via `POST /searchCompany`; free apart from a monthly allowance) and `enrichContact` (email reveal via `GET /person/lookup`, polling `/person/checkStatus`; spends lookup credits, behind `requireApproval()`). See "RocketReach" below.
- **findLeads (done)** — `lib/tools/find-leads.ts`: one server-side tool that loops search (pages 1-3 of several queries), page fetch, extraction and save until the requested count is reached or a 200s budget ends. Added because the model, left to loop `searchWeb`/`fetchPage`/`extractEntities` itself, stopped after one record. Chat `MAX_STEPS` is 48; `searchWeb` takes a `page`, retries plain keywords on Serper's free-plan 400, and failed searches are hidden in the UI.
- **Criteria screening (done)** — search filters are stored on the plan and enforced on the server; results that contradict them are never saved or shown. See "Criteria screening" below.
- **Step 3 (done)** — accounts: email/password and Google sign-in, database-backed
  sessions, and a profile gate a new account must pass before it can use the assistant.

**The assistant is strictly scoped to lead finding.** It only handles finding leads,
enriching contacts, drafting/sending outreach, managing found leads, and related
profile/preferences; everything else gets the fixed `OFF_TOPIC_REPLY`. Enforced twice:
the `## Scope` section of the base prompt, and `isInScope()` in `lib/scope.ts`, a
`generateObject` classifier run in `api/chat/route.ts` before the main model (the refusal is
persisted and streamed without tools or memory extraction). The main model can also refuse on its own: a reply that shows a "Reasoning" block with the fixed sentence came from the base prompt's `## Scope` section, not the classifier (the classifier path never emits reasoning). That section now names candidates/professionals and criteria-style briefs as in scope, and says an unsupported filter (religion) is dropped with a note rather than refusing the whole request (see also "Criteria screening"). The classifier sees the last 5
messages so short answers ("30", "Approved...") pass, **fails closed** on error (the message is
refused), and costs one small model call per user message. The classifier prompt explicitly lists long criteria-style briefs (education, years, employer, location, named sources) as in scope, after a detailed candidate search was refused; a ruling of out-of-scope is logged (`console.warn`) so a refusal can be told apart from a classifier error (logged as an error, fail closed). The schema and lead
type stay generic (prospects, investors, suppliers); the domain lives in the profile and
learned memories.

### Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack), React 19, TypeScript |
| AI | Vercel AI SDK v6 (`ai`, `@ai-sdk/react`) with `@ai-sdk/google` and `@ai-sdk/anthropic` |
| Model | Gemini Flash Lite (`GEMINI_MODEL`) or Claude Haiku (`ANTHROPIC_MODEL`), chosen by `MODEL_PROVIDER` |
| Database | PostgreSQL + Drizzle ORM (`postgres-js` driver) |
| UI | Tailwind CSS v4 + shadcn/ui (radix base, nova preset), lucide-react |
| Tool schemas | `zod` (a direct dependency since step 2, not just a transitive one) |
| Email | `nodemailer` (SMTP) and `googleapis` (Gmail send + OAuth2) |
| Auth | Hand-rolled: Node `crypto` (scrypt + random tokens), no auth library |
| Export | `exceljs` for .xlsx (browser build, dynamically imported); CSV is hand-written |

Note: `lucide-react` v1 dropped brand icons, so LinkedIn is represented by the generic
`Link2` icon.

Chosen over the previously used Node + Angular stack because the AI SDK provides streaming,
tool calling, and multi-step agent loops out of the box, all of which this product needs.
Accepted cost: a React/Next ramp-up.

### Setup

```
cp .env.example .env.local     # then fill in GOOGLE_GENERATIVE_AI_API_KEY
openssl rand -base64 32        # paste into AUTH_SECRET
createdb sales_ai
npm install
npm run db:migrate
npm run check:model            # confirms GEMINI_MODEL exists on the live API
npm run dev
```

Get a Gemini API key at https://aistudio.google.com/apikey, or a Claude API key at
https://console.anthropic.com/settings/keys and set `MODEL_PROVIDER=anthropic` (a claude.ai
subscription does not include API access; the Console is billed separately).

`README.md` is the deployment-facing document: prerequisites, every environment variable
and what breaks without it, database setup for local and hosted Postgres, the Google
OAuth console steps, build/Docker/Vercel deployment, and the ordered list of data an
operator must supply (env, migrations, account, profile gate). This file stays the
architecture and decisions record — keep operator instructions in the README and
reasoning here, and update the README when a variable, script, or migration step changes.

Everything beyond the active model provider's key and the database is optional and degrades cleanly:

| Variable | Effect when missing |
| --- | --- |
| `MODEL_PROVIDER` | Unset means `google`. An invalid value is reported as a setup error in the chat response |
| `ANTHROPIC_API_KEY` | Required only when `MODEL_PROVIDER=anthropic`; otherwise never read |
| `SEARCH_API_KEY` (Serper.dev) | `searchWeb` returns a setup message; the assistant tells the user it cannot research |
| `ROKET_REACH_API_KEY` | The `searchRocketReach` and `enrichContact` tools are not registered at all, and the prompt says no contact database is connected |
| `APOLLO_API_KEY` | The `searchApollo` and `enrichContact` tools are not registered at all, and the prompt says so |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASS` | SMTP is treated as unconfigured (all three are required); `auto` falls through to Gmail |
| `GOOGLE_OAUTH_CLIENT_ID` / `_SECRET` | The Connect Google button and the "Continue with Google" sign-in button are both hidden; the Gmail transport is unavailable, and email/password sign-in still works |
| `SEND_EMAIL` | Treated as `none` — drafts only, nothing delivered |

For local work, SMTP is the quicker path: with a Gmail account, use `smtp.gmail.com:587`
and an **App Password** (not the account password), which requires 2-Step Verification.

`AUTH_SECRET` is required — it is the pepper for session tokens, and rotating it signs
everyone out. Sign up at `/signup`, then fill in the profile the app asks for. The
assistant reads it on every request.

### Scripts

- `npm run dev` / `build` / `start` / `lint`
- `npm run db:generate` — generate a migration from `src/db/schema.ts`
- `npm run db:migrate` — apply pending migrations
- `npm run db:studio` — Drizzle Studio
- `npm run check:model` — verify `GEMINI_MODEL` against the live `models.list` endpoint

Drizzle scripts load `.env.local` via `node --env-file`, so that file must exist.

### Layout

```
src/
  proxy.ts                         optimistic cookie check (Next 16 renamed middleware)
  app/
    page.tsx                       redirects to /chat/<new uuid>
    (auth)/login, (auth)/signup    sign in / sign up, shared AuthForm
    onboarding/page.tsx            the profile gate a new account passes once
    settings/page.tsx              profile, Google connection, learned memories
    chat/layout.tsx                sidebar shell, loads conversation list
    chat/[id]/page.tsx             server component, loads history from Postgres
    api/chat/route.ts              streaming chat endpoint, tools + memory extraction
    api/conversations/route.ts     GET list
    api/conversations/[id]/route.ts GET messages, DELETE thread
    api/profile/route.ts           GET / PUT the user profile
    api/memories/route.ts          GET list, POST a fact
    api/memories/[id]/route.ts     DELETE a fact
    api/plans/[id]/route.ts        GET, PATCH (approve / cancel) - the user's gate
    api/outreach/[id]/route.ts     PATCH an edited draft
    api/entities/[id]/contact/     POST the View button: lookup once, then served from the database
    api/auth/signup|signin|signout the password routes
    api/auth/google/route.ts       Google sign-in consent start (profile + email)
    api/auth/google/callback/      Google sign-in callback, creates the session
    api/integrations/google/       the *sending* consent (gmail.send) and its callback
  components/chat/                 chat-panel, message-list, composer, sidebar,
                                   tool-part (dispatcher), plan-card,
                                   prospect-table (with export chips), draft-card,
                                   conversation-entities (context of all found records)
  components/auth/                 auth-form (login and signup)
  components/settings/             settings-screen, profile-form, onboarding-screen
  components/ui/                   shadcn primitives
  db/schema.ts, db/index.ts        Drizzle schema and client
  lib/env.ts                       validated env access, CURRENT_USER_ID, SEND_EMAIL
  lib/model.ts                     lazily constructed model provider (Gemini or Claude)
  lib/prompts.ts                   composed orchestrator prompt
  lib/scope.ts                     off-topic classifier + fixed refusal reply
  lib/conversations.ts             conversation/message data access
  lib/profile.ts                   profile read/write + prompt block
  lib/memory.ts                    memory CRUD, dedupe, automatic extraction
  lib/plans.ts                     plan rows and the server-side approval gate
  lib/entities.ts                  entity upsert/dedupe, lists, contacted flags
  lib/outreach.ts                  drafts, statuses, already-contacted lookup
  lib/mailer.ts                    the single send path: SEND_EMAIL guard + transport choice
  lib/smtp.ts                      nodemailer SMTP transport
  lib/gmail.ts                     Google OAuth tokens and the Gmail transport
  lib/tools/index.ts               the tool registry given to the model
  lib/tools/search.ts              Serper search + page text extraction
  lib/tools/apollo.ts              Apollo people search and email reveal (disabled)
  lib/tools/rocketreach.ts         RocketReach people/company search and email reveal
  lib/contact-info.ts              revealContact: cached lookup shared by View and enrichContact
  lib/types.ts                     types shared across the server/client boundary
  lib/export.ts                    client-side CSV / Excel export of found records
scripts/check-model.mjs
drizzle/                           generated migrations
```

### Conventions and decisions

- **Clickable elements use the pointer cursor, globally.** A rule in the `@layer base` of
  `app/globals.css` sets `cursor: pointer` on buttons, links, roles (tab, menuitem, option,
  checkbox, switch, radio), summary, select, labels with `for`, and checkbox/radio/file inputs,
  and `not-allowed` on disabled ones. Tailwind v4 preflight resets buttons to `default`, which
  is why this is needed. Do not add per-component `cursor-pointer`; a clickable `div` should
  use `role="button"` so it is covered.
- **Model id is config, not code.** Model ids change between releases. Always confirm with
  `npm run check:model` (it checks the active provider) rather than assuming an id is valid.
- **The model vendor is one env variable.** `MODEL_PROVIDER=google|anthropic` (default google)
  is read by `chatModel()` in `lib/model.ts`, which every model call uses (chat stream, scope
  classifier, extraction, memory), so they all switch together. Each vendor's provider is built
  lazily and only the active vendor's key is required. Switching takes effect on restart (recreate
  the container on a server). History is stored as provider-neutral AI SDK parts, so a thread can
  change provider, but reasoning blocks from one vendor may be rejected by the other on a
  mid-thread switch; retest if that appears. `activeModelLabel()` names the active model in logs.
  The default Claude model is `claude-haiku-5-5` (`ANTHROPIC_MODEL`). Not yet verified live with a
  Claude key: structured-output behaviour of `entitySchema.attributes` and large (100-record)
  extraction outputs; set `maxOutputTokens` on those `generateObject` calls if Claude truncates.
- **`messages.id` is `text`, not `uuid`.** The AI SDK client generates nanoid-style message
  ids. A `uuid` column rejects every real request.
- **`toUIMessageStreamResponse` must be passed `generateMessageId`.** Without it the SDK
  leaves the response message's id as `""` — `originalMessages` supplies one only when the
  last message is an assistant message being continued, which it never is here. Every
  assistant reply then inserted under the id `""`, and `saveMessage`'s
  `onConflictDoNothing` collapsed them all into one row. Silent: no error, no log line.
  That was the cause of the long-standing "assistant replies are not persisted" bug.
- **Reasoning parts are stripped from history before the model call** (`withoutReasoning` in
  `api/chat/route.ts`). Anthropic binds each thinking block's signature to the system prompt, so
  any prompt edit made old threads fail with "Invalid `signature` in `thinking` block". They stay
  in the database for display only. Stream errors go through `readableError`, which maps known
  provider failures (signature, rate limit, bad key) to plain sentences for the chat error banner.
- **`messages.parts` is `jsonb`** holding the AI SDK parts array, so tool calls and reasoning
  blocks persist without a migration. Do not flatten it to a text column.
- **Only terminal tool parts are persisted.** `saveMessage` drops `tool-*` and `dynamic-tool`
  parts that are not `output-available` or `output-error`, because a reloaded thread is fed
  back through `convertToModelMessages`, which throws on a tool call with no result. That
  happens whenever a stream aborts mid-tool or a plan card is left awaiting approval. A
  message left with no parts after filtering is not written at all.
- **The user message is persisted before the model is called**, so an aborted or failed
  generation never loses what the user typed. The assistant message is written in the
  stream's `onFinish`, which also fires on abort.
- **`lib/model.ts` builds the provider lazily.** Reading the API key at module load breaks
  `next build` in environments without the key, and the inactive vendor's key must never be needed.
- **`db/index.ts` opens the Postgres pool lazily too**, behind a `Proxy` around the drizzle
  instance, for the same reason: `next build` collects page data by importing every route,
  so a connection at module load made `DATABASE_URL` a build-time requirement. That only
  went unnoticed locally because `next build` loads `.env.local`; it failed the moment the
  container image was built without one. Do not move either read back to module scope.
- **Server-only modules import `server-only`.** Types crossing to client components live in
  `lib/types.ts` to avoid pulling that guard into the client bundle.
- **API routes set `runtime = "nodejs"`** — the Postgres driver needs Node APIs, and this
  avoids serverless limits truncating long streams.
- **`userId` is an explicit first parameter on every data-access function**, not something
  each function reads from the cookie itself. The chat route persists the assistant message
  and extracts memories inside `streamText`'s `onFinish`, which runs after the response has
  begun streaming, where `cookies()` is not reliably available. Resolving the id once at the
  top of the request and capturing it in the closure is correct in every context. Keep new
  data functions to that shape.
- `package.json` pins an `undici` override to `^6.28.0` to clear high-severity advisories
  reached transitively through `@ai-sdk/provider-utils`. Remove it once the SDK ships a
  fixed version.
- `AGENTS.md` is generated and rewritten by `next dev`. Leave it alone.

### The orchestrator (step 2)

**The loop.** Clarify (one batched message of questions, never an interrogation) → call
`proposePlan` → the user approves via the plan card → execute with tools → suggest one next
step. `api/chat/route.ts` runs this with `stopWhen: stepCountIs(16)`.

**Approval is enforced in the database, not the prompt.** `plans` rows carry a status, and
tools that spend credits or contact someone (`enrichContact`, `sendEmail`) call
`requireApproval()` in `lib/tools/index.ts` first. Two details matter:

- The gate returns `{ blocked: true, error }` as a normal tool result rather than throwing,
  so the model reads it and proposes a plan instead of surfacing an opaque failure.
- `updatePlanStatus` goes through `setPlanStatusAsModel`, which refuses to move a plan to
  `running` unless the user already approved it. Without that check the model could
  self-approve, because `findActiveApprovedPlan` treats `running` as active. This was a real
  hole found in testing — do not relax it.

**Postgres with `jsonb`, not MongoDB.** Considered and rejected. `entities.attributes` is
`jsonb` with a GIN index, so an investor, a supplier and a marriage prospect all fit one
table without a migration; a document store would have cost the transactional integrity,
Drizzle migrations, and the option of pg-boss, in exchange for flexibility already available.

**Entity dedupe** happens in `lib/entities.ts` by explicit lookup — email, then LinkedIn
URL, then name + organisation — because the identifier varies per row and `ON CONFLICT`
cannot switch targets. Partial unique indexes on the table are the backstop. Attributes are
merged, never replaced, so an enrichment pass does not discard the original search.

**Profile vs memory.** `user_profile` holds only the thin, permanent core (name, role,
location, sending identity, tone). Everything domain-specific is a row in `memories`.
Extraction runs in `onFinish` only on turns that actually made tool calls — running it on
every message would roughly double the cost of small talk. Both blocks render to `""` when
empty so a fresh install pays no tokens for empty headings.

**Email is the preferred channel; LinkedIn is the fallback** used only when no address is
known. LinkedIn drafts are copy-out only — there is no compliant send API, so the app never
claims it can deliver them.

**Two email transports, one guarded send path.** `lib/mailer.ts` owns `sendMail()`, which is
the only function that sends anything. Beneath it sit two dumb delivery functions that do no
policy of their own: `deliverViaSmtp` (`lib/smtp.ts`, nodemailer) and `deliverViaGmail`
(`lib/gmail.ts`, OAuth). `EMAIL_TRANSPORT` picks between them — `auto` (default) prefers SMTP
because it needs no interactive consent, then falls back to a connected Google account.

The guard had to move for this. It previously lived inside `sendGmail`; with two transports
that would have left SMTP unguarded, so it was hoisted into `sendMail` above both. **Never
put recipient rewriting or mode checks into a transport** — a second copy of that logic is
exactly how a test-mode send reaches a real prospect.

**`SEND_EMAIL` guards every outbound message**, applied in that one place:

- `none` (default, and the fallback for a missing or invalid value) — draft and log only.
- `test` — every recipient is rewritten to `TEST_EMAIL_RECIPIENT`, with the real address
  preserved in the subject prefix and in `outreach.metadata`. Verified against a local SMTP
  server: both the envelope `RCPT TO` and the `To:` header carry the test address.
- `send` — real recipients.

Every attempt writes an `outreach` row recording the mode and transport used, which is also
what powers "has this person already been contacted?" across conversations.

**Result counts are the user's choice, up to 100.** Any number from 1 to 100 is valid; 20, 30 ... 100 are only suggestions in the question. A number already in the user's message ("15 supermarkets in germany") is used as-is with no question, and is never rounded to a suggested value. The prompt and `askForCount` wording were fixed after the model asked the 20-100 question despite an explicit 15. When a request is about finding records
and no number was given, the prompt tells the model to ask in its clarifying message: "20,
30, 40 ... 100? (default 20)". The answer becomes the `limit` on `searchWeb`,
`extractEntities`, `listEntities` and `searchApollo`, all of which pass it through
`resultCount()` (default 20, ceiling `MAX_RESULTS = 100`). Serper and Apollo both accept 100
per request, so their inner caps were raised to match. The costly actions — `enrichContact`,
`draftOutreach`, `sendEmail` — deliberately keep `MAX_ACTION_BATCH = 25` per call: one call
must not spend 100 Apollo credits or send 100 emails, and must fit in `maxDuration`. The
model is told to work through larger lists in batches.

**The count question is gated server-side, not just prompted.** With only a prompt rule,
Gemini skipped the question and went straight to the plan card with the default, so
"Approve and run" silently meant 20. Now `proposePlan` takes a required `resultCount`, and
its `execute` refuses (returning `{ blocked: true, reason: "result-count", error }`, the
same shape as the approval gate) unless that number appears in a user message of this
conversation — as digits, as a word ("thirty"), or as "default" for 20. Messages are read
from the database via `loadMessages`; the user's latest message is already persisted
before the model runs. A plan counts as record-finding, and so needs a count, if any step
names a search/extract/save tool **or** its text matches find/search/list/etc. — `tool` is
optional, so the text check stops a plan that omits it from bypassing the gate. The error
text hands the model the exact question to ask. A user who states a number in their first
message ("find 30 ...") passes straight through. The count is returned with the
`proposePlan` result (not stored in `plans`, so no migration) and shown on the plan card
as "Results: N". It is not yet enforced on the search tools' own `limit`; storing it on
the plan row would allow that.

**The plan card's buttons follow the database, not the frozen tool result.** The
`proposePlan` output in message history always says `proposed`, and the card's local
state is lost whenever it remounts (reload, reopened thread), which made "Approve and
run" / "Cancel" reappear after use. `PlanCard` now fetches `GET /api/plans/[id]` on
mount and hides the buttons until that answers; once approved or cancelled they stay
gone.

**An approval can be acted on once.** A thread showed every result twice because
"Approved. Go ahead and run the plan." was sent twice (the card's buttons reappeared and
were clicked again), so the model ran the whole plan twice. `PATCH /api/plans/[id]` now
goes through `resolveProposedPlan`, whose UPDATE is conditional on `status = 'proposed'`;
a repeat returns 409 and the card syncs without resuming the model. The card also holds a
ref lock against double clicks.

**Adding a tool**: define it in `lib/tools/index.ts` with a `zod` `inputSchema`, pass a
result count through `resultCount()` (default 20, max 100) or, for anything that costs money
or contacts someone, cap the batch at `MAX_ACTION_BATCH` (25); call `requireApproval()` first if it
costs money or contacts a person, and return errors as values rather than throwing. Register
it conditionally when it depends on an optional key, so the model is never told about a
capability that would fail on every call. If the output deserves a rich card rather than a
one-line summary, add a branch in `components/chat/tool-part.tsx`.

### Criteria screening

Added because a search for male candidates returned women and companies: RocketReach results
were saved unfiltered, and the criteria existed only as chat text.

- **Criteria live on the plan.** `proposePlan` takes `criteria` (`SearchCriteria` in `lib/types.ts`;
  column `plans.criteria`, migration `0005`), shown on the plan card. `searchRocketReach`,
  `findLeads` and `saveEntities` read it from the database, so the model cannot leave a filter out.
  They therefore require an approved plan (`searchGate()` in `lib/tools/index.ts`).
- **The model reports facts, code decides.** `lib/screening.ts` asks the model, 20 records per call,
  for gender, country, graduation year and whether education, title and employer match.
  `decide()` in `lib/screening-rules.ts` turns that into `verified`, `flagged` or `rejected`. Any
  contradiction rejects; anything unconfirmed or inferred flags. A failed call flags, never verifies.
- **RocketReach filters what it can.** `school`, `degree`, `major` go into the person search (checked
  live: several schools mean any of them). Pages are read 100 at a time, up to 3 per call, and
  screened before trimming to the requested count. It has no gender or graduation-year filter.
- **Religion is never a filter**, by decision. It is not guessed from names, and
  `normalizeCriteria` strips religion terms from the criteria.
- **Gender** follows what the user asked. Inferred from a clear first name it is flagged, so most
  RocketReach results read "gender inferred".
- **`screening` is not stored on the entity**, only in tool output, because it depends on the search.
  `enrichContact` screens again from the stored lookup (no extra credit); a record it rejects shows
  "Does not match" and drops out of the export. The View button does not re-screen.
- Tests: `npx tsx --test tests/screening-rules.test.ts`.

### Exporting results

Every result table (`saveEntities` output) has two chips in its header, **Excel** and
**CSV**. Export is entirely client-side: the records are already in the chat's message
history, so there is no export endpoint and no extra query.

- **A download contains every record found in the conversation**, not just that table's
  batch, so a 100-result search saved in several batches still exports as one file.
  `MessageList` wraps the thread in `ConversationEntitiesProvider`, which runs
  `collectConversationEntities` over all `saveEntities` and `enrichContact` outputs,
  deduped by entity id. Later results merge over earlier ones (non-null fields win,
  attributes are merged), so an email revealed by enrichment appears in the row that the
  original search produced. `listEntities` output is deliberately not included: it is a
  lookup of past work, not this conversation's results.
- **Columns**: Name, Type, Organisation, Email, LinkedIn, then every attribute key with a
  value anywhere in the set (most common first, humanised), then Source and Contacted.
  Derived from the data, because the entity shape is domain-agnostic.
- **exceljs is imported dynamically** inside `toXlsx`, so it is fetched only when the
  Excel chip is clicked and stays out of the chat bundle. Bundlers pick its prebuilt
  `browser` entry (`dist/exceljs.min.js`). Chosen over SheetJS, whose npm release is stale
  with advisories, and over a hand-rolled zip writer.
- **CSV formula injection is neutralised.** Values come from scraped pages, so a cell
  starting with `= + - @` gets an apostrophe prefix in the CSV. Not applied to .xlsx:
  exceljs writes strings as string cells, never formulas (verified), and the apostrophe
  would show literally there. Side effect: a CSV phone number like `+91...` reads `'+91...`.
- CSV carries a UTF-8 BOM so Excel does not mangle non-ASCII names.
- **The preview is paginated, the export is not.** `ProspectTable` shows `PAGE_SIZE = 10`
  rows at a time with previous/next and numbered page buttons (at most 10 pages at the
  100-result ceiling). Pagination is local `useState` over the table's own rows; the
  export chips read the full conversation set from context and never see the page, so a
  download is always every record in one file. Attribute columns are derived from the
  full set rather than the visible page, so they do not shift while paging.

### Contact icons in the result table

The Contact column shows icon buttons that open the channel directly: a mail icon
(`mailto:`) and a green WhatsApp icon (`https://wa.me/<digits>`), plus the LinkedIn link.
There is no phone column in the schema; the number lives in `attributes` under `phone`
(also `mobile`, `whatsapp`, `phoneNumber`, `contactNumber`, matched case-insensitively) by
`findPhone()` in `prospect-table.tsx`. The `entitySchema` description tells the model to
use the `phone` key in international format. Phone keys are hidden from the attribute
columns so the number is not shown twice. WhatsApp needs the country code: a number
without one will open the wrong chat. Phones are only present when the source page or
Apollo supplied one; the model is told never to invent them.

### RocketReach

A second lead source beside the web, built to mirror the disabled Apollo integration
(same `EntityInput` converter shape, same approval gate on the costly step).

- **Order is a prompt rule, not code.** For any people or organisation request the model calls
  `searchRocketReach` first, then `findLeads` with `limit = requested - found`. `searchRocketReach`
  returns `stillNeeded` for that. It is a standalone tool rather than part of `findLeads`, so the
  model could skip it; the prompt line in `capabilityBlock` is the only enforcement. It is in
  `RECORD_FINDING_TOOLS`, so a plan using it needs a user-stated result count.
- **Search shows no contact details.** Search results carry only a teaser (for example just
  `gmail.com`), so `email` is always null from search. Contact details come from a lookup, which
  happens in one of two ways: the user clicks **View** on a table row (below), or the user approves
  a plan and the model runs `enrichContact`. A phone is stored in `attributes.phone` only when it is
  in international `+` form, so the WhatsApp icon never opens a wrong chat.
- **The View button and the saved lookup.** The result table has a **LinkedIn** column (just the
  profile link) and a **Contact Info** column (the mail and WhatsApp chips plus a View button).
  View calls `POST /api/entities/[id]/contact`, which runs `revealContact()` in
  `lib/contact-info.ts`. The first call looks the person up (`GET /person/lookup`, polling
  `/person/checkStatus`) and saves the **full response** in the new `entities.contact_details` jsonb
  column with `contact_fetched_at` (migration `0004`); the primary email, LinkedIn URL and an
  international phone are also copied to `email` / `attributes.phone` so dedupe, outreach and the
  icons keep working. Every later call returns the stored details and never calls RocketReach (the
  panel then says "Saved earlier, no credit used"). Details show in an inline panel under the row.
  Only people are eligible (organisations and rows with no RocketReach id, LinkedIn URL or
  name + company have a disabled button). `contact_details` is deliberately not in `EntitySummary`, so
  the large blob never enters message payloads or the export columns.
- **A View click spends a credit with no plan approval, by decision.** It is the user's own explicit
  action, on one row, against an authenticated user-scoped route. The model-driven `enrichContact`
  tool still goes through `requireApproval()`. Both use `revealContact`, so they share the cache: a
  person viewed in the table is never charged again by the tool, and vice versa. A double click or
  two tabs share one in-flight lookup (an in-process map, which is enough for a single container).
  A lookup still `searching` after about 24s returns "still processing" and saves nothing; a lookup
  that finishes with no match is not saved either (it is not charged); a finished lookup with no
  emails is saved so it is not paid for twice. If another record already owns the found email (unique
  index), the details are kept and the email is not copied.
- **Export stays in sync through a patch store.** Export reads frozen message history, so a revealed
  email would be missing from a download. `ConversationEntitiesProvider` keeps a small patch map that
  the table updates after a successful View (`useEntityPatcher()`), merged over the history records.
  After a page reload the table is rebuilt from history without the patch, so a viewed person's
  chips reappear only when View is clicked again (served from the database, no credit).
- **Entities**: people are `type: "person"` with `attributes {title, location, website,
  rocketreachId}`; companies are `type: "organisation"` with `{industry, location, website, ticker,
  rocketreachCompanyId}`; `source: "rocketreach"`. Dedupe is the existing email / LinkedIn / name +
  organisation path, so a web result and a RocketReach result for the same person merge when a
  LinkedIn URL or a matching name and organisation is present. Companies have no LinkedIn URL.
- **`enrichContact` is the same tool name Apollo used**, so the card and the export (which lists
  `tool-enrichContact` and `tool-searchRocketReach` in `lib/export.ts`) work unchanged.
- **Limits are read live, not hardcoded.** `rocketReachCredits()` calls the free `GET /account` and
  uses the *monthly* person-search and company-search rate limits. Lookups are
  `max(standard_lookup, person_export)` capped by the monthly lookup limit, because RocketReach
  draws a lookup from person-export credits first (reading only `standard_lookup` wrongly reported 0
  once that pool was spent but exports remained).
  Search stops with `fallback: "findLeads"` at zero; the reveal batch is capped to
  `min(MAX_ACTION_BATCH, lookups left)` and each result says if a person was skipped for lack of
  credits. The key first seen at integration time was a free tier (50 person searches and 50 company
  searches a month, 3 email lookups, 0 phone lookups); it was later seen with much larger
  allowances (thousands of searches and person-export credits), so do not assume either. A lookup that is still processing after about
  24s is reported as pending rather than blocking the request.
- **Verified against the live API, not the docs**, which disagreed with each other: person search is
  `POST /api/v2/person/search` with `{query:{current_title, current_employer, location, keyword},
  start, page_size}` (start is 1-based; success is HTTP 201); company search is
  `POST /api/v2/searchCompany` with `{query:{name, industry, location, keyword}, ...}` and returns
  `{companies:[{id, name, email_domain, industry_str, city, region, country_code}]}`.
  `/company/search` is a 404. The lookup and `checkStatus` request/response shapes were written from
  the docs and **not yet exercised live**; check the first real View click. Because the raw response
  is stored in `contact_details`, a wrong parser (`pickEmail`, `toContactView`) can be fixed later
  without another lookup.
- **The env var is spelled `ROKET_REACH_API_KEY`** in the existing `.env*` files; `env.rocketReachApiKey`
  also accepts `ROCKETREACH_API_KEY`.
- **Known gaps**: the "N lookups left" figure is in the tool result but the UI shows only a one-line
  summary; the model is not given a way to check credits without spending a search; whether
  re-running a lookup that was left pending is charged twice is unverified.

### Authentication and the profile gate (step 3)

**Hand-rolled, no auth library.** Everything needed was already present: Node's `crypto`
for scrypt hashing and random tokens, `googleapis` for the Google exchange, and Drizzle.
Better Auth was considered and rejected.

**Sessions are opaque database rows, not JWTs.** `createSession` mints a 32-byte token,
puts the raw value in an httpOnly cookie and stores only `sha256(token + AUTH_SECRET)` in
`sessions`. A leaked table therefore cannot be replayed, signing out is a `DELETE` rather
than a blocklist, and rotating `AUTH_SECRET` invalidates every session at once.

**Passwords** use scrypt at N=2^15 (`maxmem` must be raised explicitly; Node's default
ceiling is below what that needs) and are compared with `timingSafeEqual`. The sign-in route
hashes against a throwaway value when the email is unknown, so an unknown address and a wrong
password take the same time — otherwise the endpoint tells an attacker which addresses are
registered. Both failures return the same message, deliberately.

**Two layers of route protection.**

- `src/proxy.ts` (Next 16's rename of `middleware.ts`) only checks that the session cookie
  is *present*. It cannot validate: middleware runs on the edge runtime and the Postgres
  driver needs Node. This is UX, not security.
- The real gate is `requireOnboardedUser()` in `chat/layout.tsx`, `chat/[id]/page.tsx` and
  `settings/page.tsx`, and `requireUserId()` — via the `withUser` wrapper — in every API
  route. API routes check the session only, not profile completeness, so a half-onboarded
  user can still `PUT /api/profile`.

**The profile gate.** `REQUIRED_PROFILE_FIELDS` in `lib/types.ts` (name, role, company,
sending email) is the single definition, read by both the gate and the form. Until they are
filled, everything redirects to `/onboarding`. `/onboarding` is also the post-sign-in
landing target, because it forwards to `/` once the profile is complete — one target that is
right for a new and a returning account alike.

**Two Google flows, one OAuth client, deliberately separate.** Signing in asks for
`openid email profile` at `/api/auth/google`; sending asks for `gmail.send` at
`/api/integrations/google`. Keeping them apart means signing in never requests mailbox
access, and the app is not blocked on Google verification of a restricted scope just to
offer a login button. Both are built by `googleOAuthClient()` in `lib/google-oauth.ts` so
they cannot drift on credentials. Register **both** redirect URIs in the Google console.

The sign-in callback **verifies the `state` parameter against a short-lived cookie before
anything else**. Without that check the endpoint is a login-CSRF hole: anyone could feed it
a code and sign a visitor into an account they control. Identities are stored in
`oauth_accounts` under provider `"google-login"`, distinct from the `"google"` rows that
hold send credentials. A Google sign-in whose address matches an existing password account
**links** to it rather than creating a duplicate.

**Tenant isolation is per-query, not ambient.** The `user_id` filters that were cosmetic
before are now the boundary. Two were missing and were fixed here: `loadMessages` joins
through `conversations` (messages carry no `user_id`, so a guessed UUID used to be readable),
and `ensureConversation` returns false when the posted id belongs to someone else, which the
chat route turns into a 404 — the client mints conversation ids, so nothing else stops a
posted id from appending to another account's thread.

### Cost model

`COST_ESTIMATE.md` holds the per-thread, per-user and monthly cost estimate for the client's
pricing model (modeled, not measured; vendor prices are third-party figures to re-verify).
Headline: Gemini + Serper cost cents per thread (about $0.10-0.60); Apollo email reveals are
85-95% of cost when enrichment is used. A typical user (20 threads/month, 10 enrichments each)
is roughly $20-55/month, a heavy one $130-410. Pricing should meter Apollo reveals as a credit
bucket. Usage is not yet logged; recording `result.usage` from `streamText`/`generateObject`
plus Serper calls and Apollo reveals per conversation would turn the estimate into measured data.

### Provider price comparison

`PRICE.md` compares the APIs and per-contact price of RocketReach, Apollo.io, ZoomInfo, Cognism,
Lusha, Seamless.AI, UpLead, Hunter.io and SalesIntel (checked 2026-12-17). Each figure is marked
official, derived or third-party; update the marks along with the prices. Only RocketReach is
active. Apollo's docs now list people search as `/mixed_people/api_search`, while
`lib/tools/apollo.ts` still calls `/mixed_people/search`; fix that before re-enabling it.

### Known follow-ups

- **No email verification, no password reset, and no rate limiting on `/api/auth/signin`.**
  Rate limiting is the first thing to add before this is exposed publicly.
- Rows written before accounts existed still carry `user_id = 'local-user'` and are invisible
  to every real account. Delete them, then add `user_id` foreign keys to `users.id` with
  `on delete cascade` — the constraint cannot be applied while those orphans exist.
- Expired `sessions` rows are never swept. A job for the pg-boss worker below.
- Long-running work (outreach sequences, scheduled sends, enrichment) must not live in route
  handlers. A separate worker process is needed — pg-boss on the same Postgres is the
  expected choice.
- 4 moderate dev-only npm advisories remain via `drizzle-kit`'s deprecated `@esbuild-kit/*`
  dependencies. Not shipped, not reachable at runtime.
- `exceljs` 4.4.0 adds a moderate `uuid` advisory and pulls `archiver`/`unzipper` (with old
  `glob`/`rimraf`) for its Node file I/O. The browser `dist` bundle is what ships, and the app
  only calls `writeBuffer`, so none of that is reachable.
- As of 2026-11-18, `npm audit` also reports many advisories outside this list, including a
  **critical** one on `next` 16.3.0 and high ones on `nodemailer` and `undici`. Upgrade `next`
  first.
- Assistant messages render as plain text. Markdown rendering is not implemented. Because
  of that, the base prompt forbids the model from restating found records as a markdown
  table or list after `saveEntities`/`listEntities`/`enrichContact`: the result table card
  is the only place records appear (previously the model echoed them as raw `| **Name** |`
  pipe text under the card). This is a prompt rule only, not enforced server-side.
- Conversation titles are truncated from the first user message, not model-generated.
- Hosting target is a single Linux server: the repo in `/var/www/pa.kishul.com`, built and
  run rootless with **Podman** on `127.0.0.1:3001`, nginx terminating TLS for
  `pa.kishul.com` and reverse-proxying to it, and Postgres on the host rather than in a
  container. `Dockerfile` and `deploy/sales-ai.container` (a systemd quadlet unit) are
  committed; the operator steps are `README.md` section 6.2. The image is built **on the
  server**, so there is no registry and no cross-architecture build. This is the one place
  deployment reaches into the code: `output: "standalone"` in `next.config.ts` is required,
  because the runtime stage copies only `.next/standalone`, `.next/static` and `public/` and
  runs `node server.js` — removing that option silently breaks the image while leaving
  `npm run start` working. Migrations run from a separate `migrator` build target, which
  keeps drizzle-kit (a devDependency) out of the runtime image and means the server needs no
  Node.js of its own. Two nginx settings are not optional: `proxy_buffering off` (or the
  streamed reply arrives in one lump) and `proxy_read_timeout 300s` to match the chat route's
  `maxDuration`, since nginx's 60s default 504s a long turn mid-stream.
- **Second deployment path: `DOKER.md` + `docker-compose.yml`** for `pa-ai.kishul.com` on an
  Ubuntu server that already runs nginx for other sites. Images are built on a Mac with
  `--platform linux/amd64` (the Mac is arm64), shipped with `docker save | gzip` and `scp`, so
  there is no registry and no source or Node on the server. Compose runs Postgres in a
  container (no host Postgres changes), a `tools`-profile `migrate` service from the
  `migrator` target, and the app bound to `127.0.0.1:3010` (3010 to avoid clashing with other
  sites). The same two nginx settings (`proxy_buffering off`, `proxy_read_timeout 300s`) apply.
  The Podman path in README 6.2 remains valid for `pa.kishul.com`.
- **Third deployment path: `PODMAN.md`** for `pa-ai.kishul.com` on the same Ubuntu server
  (`147.182.228.207`), for use instead of `DOKER.md`. The image is **built on the server**,
  not on the Mac: the Mac is arm64 and the server x86_64, and `next build` under qemu amd64
  emulation segfaults (`qemu: uncaught target signal 11`), so a cross-platform build is not
  viable. The source is uploaded with `rsync` (excluding `node_modules`, `.next`, `.git`,
  `.env*`) to `~/sales-ai/src-build`, and a 4 GB swap file is added for the build. Postgres
  and the app run as two containers in one **pod** (`sales-ai`), which share `localhost`, so
  `DATABASE_URL` uses `127.0.0.1:5432` and no network DNS is needed (it differs between
  Podman 3.x on Ubuntu 22.04 and 4.x). The pod publishes only `127.0.0.1:3010`; containers
  use `--restart=always` plus `podman-restart.service` rather than quadlets, which need
  Podman 4.4+. Same two nginx settings apply. Do not run this and the Docker path on the same
  port.
- **`.env.example` previously contained a live `GOOGLE_GENERATIVE_AI_API_KEY`.** It has been
  replaced with a placeholder, but that key was committed and should be rotated at
  https://aistudio.google.com/apikey.
- Approving a plan card posts to `/api/plans/[id]` and then sends a short user message to
  hand control back to the model, because a tool result alone cannot resume a finished
  stream. If the AI SDK gains native tool approval resumption, replace that message.
- Memory dedupe is a word-set fingerprint, so it catches exact and reordered repeats but not
  paraphrases ("4 sentences" vs "four sentences"). Embeddings would fix it if it becomes a
  nuisance.
- Entity dedupe does one lookup per record. The result ceiling is now 100, so a full save is
  up to 100 sequential lookups — acceptable, but batch it if saves get slow.
- At 100 results, `saveEntities` asks the model to emit 100 records in one tool call. If
  Gemini Flash Lite truncates or times out on that, split saves into chunks.
- `enrichContact` and `sendEmail` still run inside the chat request. `maxDuration` is 300s,
  which covers the current batch caps, but scheduled sends and multi-touch sequences are
  what pg-boss is for.
