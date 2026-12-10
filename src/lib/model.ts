import "server-only";
import { createAnthropic, type AnthropicProvider } from "@ai-sdk/anthropic";
import {
  createGoogleGenerativeAI,
  type GoogleGenerativeAIProvider,
} from "@ai-sdk/google";
import { env } from "@/lib/env";

let google: GoogleGenerativeAIProvider | undefined;
let anthropic: AnthropicProvider | undefined;

/**
 * The one place a model is chosen. MODEL_PROVIDER picks the vendor, so every
 * caller (chat, scope check, extraction, memory) switches together.
 *
 * Built on first use rather than at module load, and only for the active
 * vendor. Reading a key at import time would fail `next build` in any
 * environment where the key is not present, and the inactive vendor's key
 * should never be required.
 */
export function chatModel() {
  if (env.modelProvider === "anthropic") {
    anthropic ??= createAnthropic({ apiKey: env.anthropicApiKey });
    return anthropic(env.anthropicModel);
  }
  google ??= createGoogleGenerativeAI({ apiKey: env.googleApiKey });
  return google(env.geminiModel);
}

/** For logs, for example "anthropic:claude-haiku-5-5". Never reads a key. */
export function activeModelLabel(): string {
  try {
    return env.modelProvider === "anthropic"
      ? `anthropic:${env.anthropicModel}`
      : `google:${env.geminiModel}`;
  } catch {
    return "unknown";
  }
}
