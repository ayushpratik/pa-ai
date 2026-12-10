import { revealContact } from "@/lib/contact-info";
import { withUser } from "@/lib/session";

export const runtime = "nodejs";
// A RocketReach lookup can poll for about 24 seconds before giving up.
export const maxDuration = 60;

type RouteContext = { params: Promise<{ id: string }> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const STATUS = {
  "not-found": 404,
  "not-eligible": 400,
  "no-credits": 402,
  "rate-limited": 429,
  failed: 502,
} as const;

/**
 * The View button. The first call for a person looks them up on RocketReach and
 * saves the result; every later call is answered from our database. The click
 * is the user's own action, so no plan approval is involved here (the
 * model-driven enrichContact tool still requires one).
 */
export const POST = withUser(
  async (userId, _req: Request, { params }: RouteContext) => {
    const { id } = await params;
    if (!UUID.test(id)) {
      return Response.json({ error: "Invalid id" }, { status: 400 });
    }

    const result = await revealContact(userId, id);
    if (result.ok) {
      return Response.json({
        status: "ok",
        cached: result.cached,
        contact: result.contact,
        email: result.email,
        phone: result.phone,
      });
    }
    if (result.reason === "pending") {
      return Response.json(
        { status: "pending", error: result.message },
        { status: 202 },
      );
    }
    return Response.json(
      { status: "error", reason: result.reason, error: result.message },
      { status: STATUS[result.reason] },
    );
  },
);
