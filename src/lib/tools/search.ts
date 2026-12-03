import "server-only";
import { env } from "@/lib/env";

export type SearchHit = {
  title: string;
  url: string;
  snippet: string;
};

/**
 * Serper.dev, which speaks the Google SERP shape. Kept behind this one function
 * so swapping to Tavily or Brave is a single-file change.
 */
export async function webSearch(
  query: string,
  limit: number,
  page = 1,
): Promise<SearchHit[]> {
  const key = env.searchApiKey;
  if (!key) {
    throw new Error(
      "Web search is not configured. Set SEARCH_API_KEY in .env.local to enable it.",
    );
  }

  const send = (q: string, withPage: boolean) =>
    fetch("https://google.serper.dev/search", {
      method: "POST",
      headers: { "X-API-KEY": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        q,
        num: Math.min(limit, 100),
        ...(withPage && page > 1 ? { page } : {}),
      }),
    });

  let response = await send(query, true);

  // Serper's free plan rejects some query patterns (search operators such as
  // site:, inurl:, quotes, OR). Retry once as plain keywords.
  if (response.status === 400) {
    const plain = query
      .replace(/\b(site|inurl|intitle|intext|filetype|allinurl|allintitle):\S*/gi, " ")
      .replace(/["()]/g, " ")
      .replace(/\bOR\b/g, " ")
      .replace(/(^|\s)-\S+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (plain && plain !== query) response = await send(plain, true);
  }

  if (!response.ok) {
    // Serper explains a rejection in the body; surface it, and log the query.
    const detail = (await response.text().catch(() => "")).slice(0, 300);
    console.error("[serper]", response.status, { query, num: limit }, detail);
    const hint =
      response.status === 401 || response.status === 403 || response.status === 429
        ? "Check SEARCH_API_KEY and the account's quota."
        : "The query was rejected; try rephrasing it.";
    throw new Error(`Search failed (${response.status}). ${hint} ${detail}`.trim());
  }

  const data = (await response.json()) as {
    organic?: { title?: string; link?: string; snippet?: string }[];
  };

  return (data.organic ?? [])
    .filter((hit) => hit.link)
    .slice(0, limit)
    .map((hit) => ({
      title: hit.title ?? hit.link!,
      url: hit.link!,
      snippet: hit.snippet ?? "",
    }));
}

// Pages are fed to the model, so the cap is about token cost as much as memory.
const MAX_PAGE_CHARS = 12_000;
const FETCH_TIMEOUT_MS = 12_000;

/**
 * Fetches a page and reduces it to readable text. Deliberately regex-based
 * rather than a DOM parser: this only needs to be good enough for an extraction
 * model to read, and it keeps the dependency footprint small.
 */
export async function fetchPageText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        // Some sites return a stub or a block page to unknown agents.
        "User-Agent":
          "Mozilla/5.0 (compatible; BusinessDevelopmentNinja/1.0; +https://example.invalid/bot)",
        Accept: "text/html,application/xhtml+xml",
      },
    });

    if (!response.ok) {
      throw new Error(`Fetch failed with status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("html") && !contentType.includes("text")) {
      throw new Error(`Unsupported content type: ${contentType}`);
    }

    const html = await response.text();
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&#\d+;/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, MAX_PAGE_CHARS);
  } finally {
    clearTimeout(timer);
  }
}
