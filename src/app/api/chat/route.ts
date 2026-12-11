import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  generateId,
  stepCountIs,
  streamText,
  type UIMessage,
} from "ai";
import { activeModelLabel, chatModel } from "@/lib/model";
import { buildSystemPrompt } from "@/lib/prompts";
import { buildTools } from "@/lib/tools";
import { isInScope, OFF_TOPIC_REPLY } from "@/lib/scope";
import { extractMemories } from "@/lib/memory";
import { ensureConversation, saveMessage } from "@/lib/conversations";
import { requireUserId } from "@/lib/session";

// The Postgres driver needs Node APIs, and the node runtime avoids the
// serverless execution limits that would truncate long streams.
export const runtime = "nodejs";
export const maxDuration = 300;

// A single approved plan can legitimately need several tool calls in sequence
// (search, fetch, extract, save). This bounds a runaway loop without cutting
// normal work short.
// Large result counts (up to 100) need many search / extract / save rounds.
const MAX_STEPS = 48;

/**
 * Reasoning blocks are display-only. Anthropic signs each one against the
 * system prompt and conversation it came from, so replaying them after the
 * prompt changes (or after a provider switch) is rejected with "Invalid
 * signature in thinking block". Dropping them from the history sent to the
 * model loses nothing the model needs; the UI still shows them from the DB.
 */
function withoutReasoning(messages: UIMessage[]): UIMessage[] {
  return messages.map((message) => ({
    ...message,
    parts: message.parts.filter((part) => part.type !== "reasoning"),
  }));
}

/** Turn raw provider errors into text a user can act on. */
function readableError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "");
  if (/signature|thinking/i.test(raw)) {
    return "This conversation holds saved reasoning from an earlier version of the assistant. Press Retry, or start a new chat.";
  }
  if (/rate.?limit|429|overloaded|quota/i.test(raw)) {
    return "The AI service is busy or over its limit. Wait a moment and press Retry.";
  }
  if (/api.?key|unauthori[sz]ed|401|403/i.test(raw)) {
    return "The AI service rejected the API key. Ask the operator to check the key in the environment settings.";
  }
  return "The assistant could not complete this request. Press Retry; if it keeps happening, check the server logs.";
}

type ChatRequest = {
  id?: string;
  messages?: UIMessage[];
};

export async function POST(req: Request) {
  let body: ChatRequest;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { id, messages } = body;
  if (!id || !Array.isArray(messages) || messages.length === 0) {
    return Response.json(
      { error: "Both `id` and a non-empty `messages` array are required" },
      { status: 400 },
    );
  }

  const latest = messages[messages.length - 1];
  if (latest.role !== "user") {
    return Response.json(
      { error: "The last message must be from the user" },
      { status: 400 },
    );
  }

  let userId: string;
  try {
    userId = await requireUserId();
  } catch {
    return Response.json({ error: "Not signed in" }, { status: 401 });
  }

  try {
    // Persist before calling the model so an aborted or failed generation never
    // loses what the user typed.
    const owned = await ensureConversation(userId, id, messages[0]);
    if (!owned) {
      return Response.json({ error: "Not found" }, { status: 404 });
    }
    await saveMessage(id, latest);
  } catch (error) {
    console.error("Failed to persist user message", error);
    return Response.json(
      { error: "Could not save your message. Is Postgres running?" },
      { status: 500 },
    );
  }

  let model;
  let system: string;
  const tools = buildTools(id, userId);
  try {
    model = chatModel();
    system = await buildSystemPrompt(userId, Object.keys(tools));
  } catch (error) {
    // Missing key for the active MODEL_PROVIDER, or an invalid provider value.
    // Surface the setup message instead of an opaque 500.
    console.error("Model configuration error", error);
    return Response.json(
      { error: error instanceof Error ? error.message : "Model not configured" },
      { status: 500 },
    );
  }

  // Strict topic gate: anything outside lead finding gets a fixed reply and
  // never reaches the main model or its tools.
  if (!(await isInScope(messages))) {
    const refusal: UIMessage = {
      id: generateId(),
      role: "assistant",
      parts: [{ type: "text", text: OFF_TOPIC_REPLY }],
    };
    try {
      await saveMessage(id, refusal);
    } catch (error) {
      console.error("Failed to persist refusal", error);
    }
    const textId = generateId();
    return createUIMessageStreamResponse({
      stream: createUIMessageStream({
        execute({ writer }) {
          writer.write({ type: "start", messageId: refusal.id });
          writer.write({ type: "text-start", id: textId });
          writer.write({ type: "text-delta", id: textId, delta: OFF_TOPIC_REPLY });
          writer.write({ type: "text-end", id: textId });
          writer.write({ type: "finish" });
        },
      }),
    });
  }

  const result = streamText({
    model,
    system,
    tools,
    stopWhen: stepCountIs(MAX_STEPS),
    messages: await convertToModelMessages(withoutReasoning(messages)),
    onError({ error }) {
      console.error(`Model stream error (${activeModelLabel()})`, error);
    },
  });

  return result.toUIMessageStreamResponse({
    originalMessages: messages,
    // Required, not optional. Without it the SDK leaves the response message's
    // id as an empty string (originalMessages only supplies one when the last
    // message is an assistant message being continued, which it never is here).
    // Every assistant reply then inserts under the id "", and the primary key
    // collapses them all into a single row with no error to notice.
    generateMessageId: generateId,
    async onFinish({ responseMessage }) {
      // Also fires when the client aborts, so partial replies are kept.
      try {
        if (responseMessage.parts.length > 0) {
          await saveMessage(id, responseMessage);
        }
      } catch (error) {
        console.error("Failed to persist assistant message", error);
      }

      // Only worth a model call on turns that actually did something. Running
      // this on every message would roughly double the cost of small talk.
      const didWork = responseMessage.parts.some((part) =>
        part.type.startsWith("tool-"),
      );
      if (!didWork) return;

      const transcript = [...messages, responseMessage]
        .slice(-6)
        .map((message) => {
          const text = message.parts
            .filter((part) => part.type === "text")
            .map((part) => ("text" in part ? part.text : ""))
            .join(" ");
          return text ? `${message.role}: ${text}` : "";
        })
        .filter(Boolean)
        .join("\n");

      await extractMemories(userId, transcript);
    },
    onError(error) {
      // Returned to the client as the stream's error text.
      console.error("Chat stream failed", error);
      return readableError(error);
    },
  });
}
