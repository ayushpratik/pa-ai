/**
 * Verifies that the configured model exists on the live API of the active
 * provider (MODEL_PROVIDER, default google). Model ids change between releases,
 * so confirm rather than assume.
 *
 * Run: npm run check:model
 */

const provider = (process.env.MODEL_PROVIDER || "google").trim().toLowerCase();

if (provider === "anthropic") {
  await checkAnthropic();
} else if (provider === "google") {
  await checkGoogle();
} else {
  console.error(`Invalid MODEL_PROVIDER "${provider}". Use google or anthropic.`);
  process.exit(1);
}

async function checkGoogle() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
  const wanted = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

  if (!apiKey) {
    console.error("GOOGLE_GENERATIVE_AI_API_KEY is not set in .env.local");
    process.exit(1);
  }

  const res = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models?pageSize=200",
    { headers: { "x-goog-api-key": apiKey } },
  );

  if (!res.ok) {
    console.error(`models.list failed: ${res.status} ${await res.text()}`);
    process.exit(1);
  }

  const { models = [] } = await res.json();
  const generateCapable = models.filter((m) =>
    (m.supportedGenerationMethods ?? []).includes("generateContent"),
  );
  const names = generateCapable.map((m) => m.name.replace(/^models\//, ""));

  console.log("Provider: google");
  console.log("Flash / Flash-Lite models supporting generateContent:");
  for (const n of names.filter((n) => n.includes("flash"))) {
    console.log(`  ${n}${n === wanted ? "   <-- GEMINI_MODEL" : ""}`);
  }

  if (names.includes(wanted)) {
    console.log(`\nOK: "${wanted}" is available.`);
  } else {
    console.error(`\nFAIL: "${wanted}" is not in the list above. Update GEMINI_MODEL in .env.local.`);
    process.exit(1);
  }
}

async function checkAnthropic() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  const wanted = process.env.ANTHROPIC_MODEL || "claude-haiku-5-5";

  if (!apiKey) {
    console.error("ANTHROPIC_API_KEY is not set in .env.local");
    process.exit(1);
  }

  const res = await fetch("https://api.anthropic.com/v1/models?limit=100", {
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
  });

  if (!res.ok) {
    console.error(`models list failed: ${res.status} ${await res.text()}`);
    process.exit(1);
  }

  const { data = [] } = await res.json();
  const names = data.map((m) => m.id);

  console.log("Provider: anthropic");
  console.log("Models available to this key:");
  for (const n of names) {
    console.log(`  ${n}${n === wanted ? "   <-- ANTHROPIC_MODEL" : ""}`);
  }

  if (names.includes(wanted)) {
    console.log(`\nOK: "${wanted}" is available.`);
  } else {
    console.error(`\nFAIL: "${wanted}" is not in the list above. Update ANTHROPIC_MODEL in .env.local.`);
    process.exit(1);
  }
}
