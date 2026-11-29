import { Hono } from "hono";
import type { Context, Next } from "hono";
import {
  validateCreateQrInput,
  validateUpdateQrInput,
} from "../shared/validation.ts";
import {
  buildClearSessionCookieHeader,
  buildSessionCookieHeader,
  createSessionToken,
  extractCookie,
  isAuthConfigured,
  SESSION_COOKIE_NAME,
  verifyAdminPassword,
  verifySessionToken,
} from "./auth.ts";
import {
  checkInquiryRateLimit,
  createInquiry,
  validateInquiryInput,
} from "./inquiries.ts";
import { logEvent } from "./logger.ts";
import {
  ConflictError,
  createQrCode,
  deleteQrCode,
  getDashboardStats,
  getQrCodeById,
  listQrCodesWithStats,
  NotFoundError,
  updateQrCode,
} from "./qr-service.ts";
import {
  checkLoginRateLimit,
  recordFailedLogin,
  resetLoginRateLimit,
} from "./rate-limit.ts";
import { handleQrRedirect } from "./redirect.ts";
import type { WorkerEnv } from "./types.ts";

type AppContext = {
  Bindings: WorkerEnv;
  Variables: {
    requestId: string;
  };
};

export const app = new Hono<AppContext>();

// Request correlation ID & security headers
app.use("*", async (c, next) => {
  const requestId = c.req.header("cf-ray") ?? crypto.randomUUID();
  c.set("requestId", requestId);

  const startedAt = Date.now();
  await next();

  c.header("X-Request-Id", requestId);
  c.header("X-Content-Type-Options", "nosniff");
  c.header("X-Frame-Options", "DENY");
  c.header("Referrer-Policy", "strict-origin-when-cross-origin");

  if (c.req.path.startsWith("/api/")) {
    c.header("Cache-Control", "no-store");
  }

  logEvent("info", "http_request", {
    requestId,
    method: c.req.method,
    path: c.req.path,
    status: c.res.status,
    durationMs: Date.now() - startedAt,
  });
});

// Health & readiness probe
app.get("/health", async (c) => {
  const requestId = c.get("requestId");
  try {
    await c.env.DB.prepare("SELECT 1").first();
    await c.env.QR_CACHE.get("__health_probe__");
    return c.json({
      status: "ok",
      configured: isAuthConfigured(c.env),
      requestId,
    });
  } catch (err) {
    logEvent("error", "health_check_failed", {
      requestId,
      error: String(err),
    });
    return c.json(
      {
        status: "degraded",
        error: "Storage bindings unavailable.",
        requestId,
      },
      503,
    );
  }
});

// Public dynamic QR redirect route
app.get("/q/:slug", handleQrRedirect);
app.on("HEAD", "/q/:slug", handleQrRedirect);

// Cloud edition inquiry capture (rate-limited)
app.post("/api/inquiries", async (c) => {
  const requestId = c.get("requestId");
  const clientIp =
    c.req.header("cf-connecting-ip") ??
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";

  const allowed = await checkInquiryRateLimit(c.env.QR_CACHE, clientIp);
  if (!allowed) {
    return c.json(
      { error: "Too many requests. Please try again later.", code: "RATE_LIMITED", requestId },
      429,
    );
  }

  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json(
      { error: "Invalid JSON payload.", code: "BAD_REQUEST", requestId },
      400,
    );
  }

  const validated = validateInquiryInput(raw);
  if (!validated.ok) {
    return c.json(
      { error: validated.error, code: "VALIDATION_ERROR", requestId },
      400,
    );
  }

  const created = await createInquiry(c.env, validated.value);
  logEvent("info", "inquiry_received", {
    requestId,
    inquiryId: created.id,
    plan: validated.value.plan,
  });
  return c.json({ ok: true, id: created.id }, 201);
});

// Auth endpoints
app.get("/api/auth/status", async (c) => {
  const configured = isAuthConfigured(c.env);
  if (!configured) {
    return c.json({ configured: false, authenticated: false });
  }
  const token = extractCookie(c.req.header("cookie"), SESSION_COOKIE_NAME);
  const authenticated = await verifySessionToken(c.env, token);
  return c.json({ configured: true, authenticated });
});

app.post("/api/auth/login", async (c) => {
  const requestId = c.get("requestId");
  if (!isAuthConfigured(c.env)) {
    return c.json(
      {
        error:
          "ADMIN_PASSWORD is not configured. Set it using `wrangler secret put ADMIN_PASSWORD` or in Cloudflare Workers settings.",
        code: "NOT_CONFIGURED",
        requestId,
      },
      503,
    );
  }

  const clientIp =
    c.req.header("cf-connecting-ip") ??
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ??
    "local";

  const limit = await checkLoginRateLimit(c.env.QR_CACHE, clientIp);
  if (!limit.allowed) {
    logEvent("warn", "login_rate_limited", { requestId, clientIp });
    c.header("Retry-After", String(limit.retryAfterSeconds));
    return c.json(
      {
        error: "Too many login attempts. Please wait 15 minutes and try again.",
        code: "RATE_LIMITED",
        requestId,
      },
      429,
    );
  }

  let body: { password?: unknown };
  try {
    body = await c.req.json();
  } catch {
    return c.json(
      { error: "Invalid JSON payload.", code: "BAD_REQUEST", requestId },
      400,
    );
  }

  const password = typeof body.password === "string" ? body.password : "";
  const valid = await verifyAdminPassword(c.env, password);

  if (!valid) {
    await recordFailedLogin(c.env.QR_CACHE, clientIp);
    logEvent("warn", "login_failed", { requestId, clientIp });
    return c.json(
      { error: "Incorrect admin password.", code: "UNAUTHORIZED", requestId },
      401,
    );
  }

  await resetLoginRateLimit(c.env.QR_CACHE, clientIp);
  const token = await createSessionToken(c.env);
  const isSecure = new URL(c.req.url).protocol === "https:";
  c.header("Set-Cookie", buildSessionCookieHeader(token, isSecure));

  logEvent("info", "login_succeeded", { requestId });
  return c.json({ ok: true });
});

app.post("/api/auth/logout", (c) => {
  const isSecure = new URL(c.req.url).protocol === "https:";
  c.header("Set-Cookie", buildClearSessionCookieHeader(isSecure));
  return c.json({ ok: true });
});

// Authentication middleware for protected /api/* routes
async function requireAuth(c: Context<AppContext>, next: Next) {
  const requestId = c.get("requestId");
  if (!isAuthConfigured(c.env)) {
    return c.json(
      {
        error: "ADMIN_PASSWORD is not configured.",
        code: "NOT_CONFIGURED",
        requestId,
      },
      503,
    );
  }

  const token = extractCookie(c.req.header("cookie"), SESSION_COOKIE_NAME);
  const authenticated = await verifySessionToken(c.env, token);
  if (!authenticated) {
    return c.json(
      { error: "Authentication required.", code: "UNAUTHORIZED", requestId },
      401,
    );
  }

  await next();
}

// Protected QR CRUD & Stats API
app.use("/api/qr", requireAuth);
app.use("/api/qr/*", requireAuth);
app.use("/api/stats", requireAuth);

app.get("/api/stats", async (c) => {
  const stats = await getDashboardStats(c.env);
  return c.json(stats);
});

app.get("/api/qr", async (c) => {
  const items = await listQrCodesWithStats(c.env);
  return c.json({ items });
});

app.post("/api/qr", async (c) => {
  const requestId = c.get("requestId");
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json(
      { error: "Invalid JSON payload.", code: "BAD_REQUEST", requestId },
      400,
    );
  }

  const validated = validateCreateQrInput(raw);
  if (!validated.ok) {
    return c.json(
      { error: validated.error, code: "VALIDATION_ERROR", requestId },
      400,
    );
  }

  try {
    const created = await createQrCode(c.env, validated.value);
    logEvent("info", "qr_created", {
      requestId,
      qrId: created.id,
      slug: created.slug,
    });
    return c.json({ item: created }, 201);
  } catch (err) {
    if (err instanceof ConflictError) {
      return c.json(
        { error: err.message, code: "CONFLICT", requestId },
        409,
      );
    }
    throw err;
  }
});

app.get("/api/qr/:id", async (c) => {
  const requestId = c.get("requestId");
  const item = await getQrCodeById(c.env, c.req.param("id"));
  if (!item) {
    return c.json(
      { error: "QR code not found.", code: "NOT_FOUND", requestId },
      404,
    );
  }
  return c.json({ item });
});

app.patch("/api/qr/:id", async (c) => {
  const requestId = c.get("requestId");
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    return c.json(
      { error: "Invalid JSON payload.", code: "BAD_REQUEST", requestId },
      400,
    );
  }

  const validated = validateUpdateQrInput(raw);
  if (!validated.ok) {
    return c.json(
      { error: validated.error, code: "VALIDATION_ERROR", requestId },
      400,
    );
  }

  try {
    const updated = await updateQrCode(
      c.env,
      c.req.param("id"),
      validated.value,
    );
    logEvent("info", "qr_updated", {
      requestId,
      qrId: updated.id,
      slug: updated.slug,
    });
    return c.json({ item: updated });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return c.json(
        { error: err.message, code: "NOT_FOUND", requestId },
        404,
      );
    }
    if (err instanceof ConflictError) {
      return c.json(
        { error: err.message, code: "CONFLICT", requestId },
        409,
      );
    }
    throw err;
  }
});

app.delete("/api/qr/:id", async (c) => {
  const requestId = c.get("requestId");
  try {
    await deleteQrCode(c.env, c.req.param("id"));
    logEvent("info", "qr_deleted", {
      requestId,
      qrId: c.req.param("id"),
    });
    return c.json({ ok: true });
  } catch (err) {
    if (err instanceof NotFoundError) {
      return c.json(
        { error: err.message, code: "NOT_FOUND", requestId },
        404,
      );
    }
    throw err;
  }
});

// Unknown /api/* routes return JSON 404
app.all("/api/*", (c) => {
  return c.json(
    {
      error: "API endpoint not found.",
      code: "NOT_FOUND",
      requestId: c.get("requestId"),
    },
    404,
  );
});

// Structured global error handler (never leaks stack traces)
app.onError((err, c) => {
  const requestId = c.get("requestId");
  logEvent("error", "unhandled_error", {
    requestId,
    path: c.req.path,
    error: err instanceof Error ? err.message : String(err),
  });
  return c.json(
    {
      error: "An unexpected server error occurred.",
      code: "INTERNAL_ERROR",
      requestId,
    },
    500,
  );
});

export default app;
