# Regenerating the Gemini API key

This covers `GOOGLE_GENERATIVE_AI_API_KEY`, the key the app uses for the chat model
(`GEMINI_MODEL`, currently `gemini-3.5-flash-lite`).

## First: what the error in ERROR.md actually is

Nothing has expired. The key is valid. The log shows an HTTP 429 `RESOURCE_EXHAUSTED`:

```
Quota exceeded for metric: generate_content_free_tier_requests, limit: 15,
model: gemini-3.5-flash-lite
Generate content requests per minute limit exceeded on Free Tier.
```

- The key is on Google's **free tier**, which allows **15 requests per minute** per model.
- `findLeads` reads several pages in parallel and makes one model call per page, so it
  exceeds 15 a minute and every retry fails. The `POST /api/chat` took 6.8 minutes.
- **The quota belongs to the Google Cloud project, not to the key.** A new key created in the
  same project has the same 15 per minute limit and the error will not go away.

So regenerating the key only helps if the new key lives in a **different project** or a
project with **billing enabled** (steps 1 to 3 below). If the old key was leaked or you just
want to rotate it, use steps 1, 2 and 4 to 7.

## Steps

### 1. Open Google AI Studio

Go to https://aistudio.google.com/apikey and sign in with the Google account that owns
the project.

### 2. Create the new key

1. Click **Create API key**.
2. Choose the project:
   - **A project with billing enabled** to remove the free-tier limit (recommended; see step 3), or
   - **Create API key in new project** for a fresh free-tier quota (still 15 per minute, but a
     separate pool), or
   - the existing project, if you are only rotating the key.
3. Copy the key now. Treat it as a password: do not paste it into chat, commits or screenshots.

### 3. Remove the rate limit (billing)

On the same page, find the project in the keys table. If it shows **Free tier**, click
**Set up billing** and link a Cloud Billing account. After that the project moves to the
paid tier with much higher per-minute limits. Check the limits for your model at
https://aistudio.google.com/rate-limit.

If you stay on the free tier, expect 429 errors on any search that reads many pages.

### 4. Update the local files

The key is present in three files. Replace the value on the `GOOGLE_GENERATIVE_AI_API_KEY=`
line in each, with no quotes and no spaces:

- `.env.local` (used by `npm run dev`; note it contains a commented-out older key line, edit
  the one without a leading `#`)
- `.env`
- `.env.production`

`.env.example` must keep the placeholder `your-key-here`. Never put a real key in it.

### 5. Confirm the key and model work

```
npm run check:model
```

It should list `gemini-3.5-flash-lite` as available. Then restart the dev server
(`Ctrl+C`, `npm run dev`), because env files are read at startup.

### 6. Update the server

Edit the env file on the server, then recreate the app container so it reads the new value.

Podman deployment (`PODMAN.md`):

```
nano ~/sales-ai/.env
grep GOOGLE_GENERATIVE_AI_API_KEY ~/sales-ai/.env   # check it no longer says PASTE_YOUR_GEMINI_KEY_HERE
podman rm -f sales-ai-app
# then re-run the same `podman run -d --name sales-ai-app --pod sales-ai ...` command from PODMAN.md
```

Docker Compose deployment (`DOKER.md`):

```
nano /opt/sales-ai/.env
cd /opt/sales-ai && docker compose up -d --force-recreate app
```

Container environment is fixed when the container is created, so a plain `restart` is not
enough on Podman. Recreate it.

### 7. Revoke the old key

Back at https://aistudio.google.com/apikey, delete the old key (the trash icon on its row)
once the app works with the new one. This matters most for the key that was once committed
in `.env.example` (see the note in `CLAUDE.md`): that key must be revoked.

## After the change

- Try a lead search (for example 15 results). A paid-tier key should finish in well under a
  minute and `ERROR.md`-style 429 lines should stop.
- If 429 persists after upgrading, confirm the key belongs to the billed project in the
  AI Studio keys table, and that the server was recreated (step 6), not just edited.
- If you must stay on the free tier, the app needs to slow its model calls (fewer parallel
  page reads in `src/lib/tools/find-leads.ts`). That is a code change, not a key change.

---

# Switching to Claude (Anthropic) instead

The app can use Claude instead of Gemini. This also avoids the Gemini free-tier limit.

1. **Use the API, not the subscription.** A claude.ai Pro or Max plan does not include API
   access. Go to https://console.anthropic.com, open **Billing**, and add prepaid credit.
2. Open https://console.anthropic.com/settings/keys, click **Create Key**, and copy it once.
3. In `.env.local` (and `.env`, `.env.production`, and the server `.env`) set:

   ```
   MODEL_PROVIDER=anthropic
   ANTHROPIC_API_KEY=sk-ant-...
   ANTHROPIC_MODEL=claude-haiku-5-5
   ```

4. Check it: `npm run check:model` should list `claude-haiku-5-5` and say OK.
5. Restart `npm run dev`. On a server, edit the server `.env` and recreate the app container.

To go back to Gemini, set `MODEL_PROVIDER=google` (or remove the line) and restart. Only the key
for the selected provider is required. Never put a real key in `.env.example`.
