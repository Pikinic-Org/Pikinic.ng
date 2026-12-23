// Tests for seminar registration. The database and Zoho are replaced with fakes,
// so these need no real keys. Run with: pnpm test (or npm test).
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import assert from "node:assert/strict";
import { isAllowedOrigin, withCors } from "@/server/modules/seminar/seminar.cors";
import { registerSeminarInputSchema } from "@/server/modules/seminar/seminar.schema";

// The database client refuses to load without a connection string. It never connects here.
process.env.DATABASE_URL = "postgresql://unused:unused@localhost:1/unused";
const { addToEmailList } = await import("@/server/modules/seminar/seminar.service");

const answers = {
  edition: "2027-01",
  name: "Ada Obi",
  email: "Ada@Example.com ",
  whatsapp: "+2348031234567",
  role: "Parent / guardian",
  childName: "Chidi Obi",
  city: "",
  countries: ["UK", "Italy"],
  intake: "September 2027",
  level: "Master's",
  stage: "Applying now",
  interest: "All three",
  question: "",
  consultation: "Yes, please contact me",
  channel: "WhatsApp",
  consent: true,
  source: "PADI",
};

const accepts = (change: object) => registerSeminarInputSchema.safeParse({ ...answers, ...change }).success;

describe("registration answers", () => {
  it("accepts what the form sends and tidies it", () => {
    const parsed = registerSeminarInputSchema.parse(answers);
    assert.equal(parsed.email, "ada@example.com");
    assert.equal(parsed.source, "padi");
    assert.equal(parsed.city, undefined);
    assert.equal(parsed.question, undefined);
  });

  it("needs every required answer", () => {
    const optional = [
      "childName",
      "city",
      "question",
      "source",
      "countries",
      "intake",
      "level",
      "stage",
      "interest",
      "channel",
    ];
    for (const field of Object.keys(answers).filter((key) => !optional.includes(key))) {
      assert.equal(accepts({ [field]: undefined }), false, field);
    }
    for (const field of optional) assert.equal(accepts({ [field]: undefined }), true, field);
  });

  it("accepts the short form and marks the dropped questions", () => {
    const { edition, name, email, whatsapp, role, consultation, consent, source } = answers;
    const parsed = registerSeminarInputSchema.parse({
      edition, name, email, whatsapp, role, consultation, consent, source,
    });
    assert.deepEqual(parsed.countries, []);
    for (const field of ["intake", "level", "stage", "interest", "channel"] as const) {
      assert.equal(parsed[field], "Not asked", field);
    }
  });

  it("rejects answers that are not on the form", () => {
    assert.equal(accepts({ stage: "Nowhere" }), false);
    assert.equal(accepts({ countries: ["Mars"] }), false);
    assert.equal(accepts({ role: "Teacher" }), false);
    assert.equal(accepts({ consent: false }), false);
    assert.equal(accepts({ edition: "2027-13" }), false);
    assert.equal(accepts({ whatsapp: "08031234567" }), false);
    assert.equal(accepts({ email: "ada" }), false);
  });

  it("keeps the registration when the link tag is malformed", () => {
    assert.equal(registerSeminarInputSchema.parse({ ...answers, source: "<script>" }).source, "website");
  });
});

describe("allowed sites", () => {
  const env = process.env as Record<string, string | undefined>;
  const nodeEnv = env.NODE_ENV;
  afterEach(() => {
    if (nodeEnv === undefined) delete env.NODE_ENV;
    else env.NODE_ENV = nodeEnv;
  });

  it("allows only the seminar site in production", () => {
    env.NODE_ENV = "production";
    assert.equal(isAllowedOrigin("https://webinar.pikinic.ng"), true);
    assert.equal(isAllowedOrigin("https://webinar.pikinic.ng.evil.com"), false);
    assert.equal(isAllowedOrigin("http://localhost:3100"), false);
  });

  it("also allows localhost in development", () => {
    env.NODE_ENV = "development";
    assert.equal(isAllowedOrigin("http://localhost:3100"), true);
    assert.equal(isAllowedOrigin("http://localhost.evil.com"), false);
  });

  it("gives other sites no CORS permission", () => {
    const request = new Request("https://www.pikinic.ng", { headers: { origin: "https://evil.com" } });
    assert.equal(withCors(request, new Response()).headers.get("Access-Control-Allow-Origin"), null);
  });
});

describe("addToEmailList", () => {
  const input = registerSeminarInputSchema.parse(answers);
  const realFetch = globalThis.fetch;
  let urls: string[] = [];

  beforeEach(() => {
    urls = [];
    for (const key of ["CLIENT_ID", "CLIENT_SECRET", "REFRESH_TOKEN"]) process.env[`ZOHO_CAMPAIGNS_${key}`] = "test";
    process.env.ZOHO_CAMPAIGNS_LIST_KEY_SEMINAR = "list";
    mock.method(console, "error", () => {});
    globalThis.fetch = (async (url: string) => {
      urls.push(String(url));
      if (String(url).includes("/oauth/")) return Response.json({ access_token: "token", expires_in: 3600 });
      return Response.json({ status: "success" });
    }) as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
    mock.restoreAll();
  });

  it("does not throw when Zoho is down, so the saved registration stands", async () => {
    globalThis.fetch = (async () => {
      throw new Error("Zoho is down");
    }) as typeof fetch;
    await addToEmailList(input);
  });

  it("adds the person to the seminar list and sends nothing to Zoho CRM", async () => {
    await addToEmailList(input);
    assert.ok(urls.some((url) => url.includes("listsubscribe") && url.includes("listkey=list")));
    assert.equal(urls.some((url) => url.includes("/crm/")), false);
  });

  it("does nothing until a list is set up", async () => {
    delete process.env.ZOHO_CAMPAIGNS_LIST_KEY_SEMINAR;
    await addToEmailList(input);
    assert.deepEqual(urls, []);
  });
});
