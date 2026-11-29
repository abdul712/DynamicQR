import type { WorkerEnv } from "./types.ts";

const ALLOWED_PLANS = new Set(["setup-39", "agency-79"]);
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INQUIRY_WINDOW_SECONDS = 60 * 60; // 1 hour
const MAX_INQUIRIES_PER_HOUR = 5;

export interface InquiryInput {
  plan: "setup-39" | "agency-79";
  email: string;
  businessName: string;
  domain: string;
  notes: string;
}

export function validateInquiryInput(
  body: unknown,
): { ok: true; value: InquiryInput } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Invalid request payload." };
  }
  const input = body as Record<string, unknown>;

  const plan = typeof input.plan === "string" ? input.plan.trim() : "";
  if (!ALLOWED_PLANS.has(plan)) {
    return { ok: false, error: "Please select a valid option." };
  }

  const email = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const businessName =
    typeof input.businessName === "string"
      ? input.businessName.trim().slice(0, 120)
      : "";
  const domain =
    typeof input.domain === "string" ? input.domain.trim().slice(0, 120) : "";
  const notes =
    typeof input.notes === "string" ? input.notes.trim().slice(0, 500) : "";

  return {
    ok: true,
    value: {
      plan: plan as "setup-39" | "agency-79",
      email,
      businessName,
      domain,
      notes,
    },
  };
}

export async function checkInquiryRateLimit(
  kv: KVNamespace,
  clientIp: string,
): Promise<boolean> {
  const key = `rl:inquiry:${clientIp}`;
  const raw = await kv.get(key);
  const count = raw ? Number.parseInt(raw, 10) : 0;
  if (Number.isFinite(count) && count >= MAX_INQUIRIES_PER_HOUR) {
    return false;
  }
  const next = (Number.isFinite(count) && count > 0 ? count : 0) + 1;
  await kv.put(key, String(next), { expirationTtl: INQUIRY_WINDOW_SECONDS });
  return true;
}

export async function createInquiry(
  env: WorkerEnv,
  input: InquiryInput,
): Promise<{ id: string; createdAt: string }> {
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();

  await env.DB.prepare(
    `INSERT INTO inquiries (id, plan, email, business_name, domain, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      input.plan,
      input.email,
      input.businessName,
      input.domain,
      input.notes,
      createdAt,
    )
    .run();

  return { id, createdAt };
}
