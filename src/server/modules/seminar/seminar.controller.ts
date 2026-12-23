import { ZodError } from "zod";
import { ok, fail, failFromError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/session";
import { getClientIp, isRateLimited } from "@/lib/rate-limit";
import { csvResponse } from "@/server/modules/shared/csv";
import { isAllowedOrigin, withCors } from "@/server/modules/seminar/seminar.cors";
import { listSeminarQuerySchema, registerSeminarInputSchema } from "@/server/modules/seminar/seminar.schema";
import * as seminarService from "@/server/modules/seminar/seminar.service";

// Mobile carriers and campus Wi-Fi put many people behind one address, so this
// allows a group. The hidden "website" field catches bots.
const RATE_LIMIT = 100;
const RATE_WINDOW_MS = 10 * 60 * 1000;

const handleError = (error: unknown, fallbackMessage: string) => {
  if (error instanceof ZodError) return fail(error.issues[0]?.message ?? "Invalid input.", 400);
  return failFromError(error, fallbackMessage);
};

// ---- Public ----------------------------------------------------------------

export function preflight(request: Request) {
  return withCors(request, new Response(null, { status: 204 }));
}

// Every answer goes through withCors, errors included, or the browser would
// hide the reason from the form.
export async function register(request: Request) {
  return withCors(request, await handleRegister(request));
}

async function handleRegister(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && !isAllowedOrigin(origin)) return fail("Not allowed from this site.", 403);

  if (isRateLimited(`seminar-register:${getClientIp(request)}`, RATE_LIMIT, RATE_WINDOW_MS)) {
    return fail("Too many attempts. Please try again in a few minutes.", 429);
  }

  try {
    const raw = await request.json();
    // Honeypot: answer as if it worked so the bot moves on, but save nothing.
    if (raw && typeof raw === "object" && "website" in raw && raw.website) return ok({ ok: true }, 201);

    await seminarService.registerForSeminar(registerSeminarInputSchema.parse(raw));
    return ok({ ok: true }, 201);
  } catch (error) {
    if (error instanceof SyntaxError) return fail("Invalid request body.", 400);
    return handleError(error, "Could not save your registration. Please try again.");
  }
}

// ---- Admin -----------------------------------------------------------------

export async function listAdmin(request: Request) {
  const session = await requireAdminSession();
  if (!session) return fail("Unauthorized.", 401);

  try {
    const params = new URL(request.url).searchParams;
    const registrations = await seminarService.listRegistrations(
      listSeminarQuerySchema.parse({
        edition: params.get("edition") || undefined,
        consultation: params.get("consultation") || undefined,
      })
    );

    if (params.get("format") === "csv") {
      return csvResponse(
        "seminar-registrations",
        [
          "Edition",
          "Name",
          "Email",
          "WhatsApp",
          "Role",
          "Child's name",
          "City",
          "Countries",
          "Intake",
          "Level",
          "Stage",
          "Interest",
          "Question",
          "Consultation",
          "Heard from",
          "Link source",
          "Consent given",
          "Registered",
        ],
        registrations.map((r) => [
          r.edition,
          r.name,
          r.email,
          r.whatsapp,
          r.role,
          r.childName,
          r.city,
          r.countries.join(", "),
          r.intake,
          r.level,
          r.stage,
          r.interest,
          r.question,
          r.consultation,
          r.channel,
          r.source,
          r.consentAt,
          r.createdAt,
        ])
      );
    }

    return ok(registrations);
  } catch (error) {
    return handleError(error, "Could not load seminar registrations.");
  }
}

export async function removeAdmin(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await requireAdminSession();
  if (!session) return fail("Unauthorized.", 401);

  try {
    const { id } = await params;
    await seminarService.deleteRegistration(id);
    return ok({ ok: true });
  } catch (error) {
    return handleError(error, "Could not delete that registration.");
  }
}
