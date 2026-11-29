import type { CreateQrInput, UpdateQrInput } from "./types.ts";

const MAX_URL_LENGTH = 2048;
const MAX_NAME_LENGTH = 100;
const MAX_LABEL_LENGTH = 40;
const SLUG_REGEX = /^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

const RESERVED_SLUGS = new Set([
  "api",
  "q",
  "health",
  "login",
  "logout",
  "admin",
  "assets",
  "static",
  "favicon",
  "robots",
]);

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

export function validateTargetUrl(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Destination URL must be a string." };
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Destination URL is required." };
  }
  if (trimmed.length > MAX_URL_LENGTH) {
    return {
      ok: false,
      error: `Destination URL must be ${MAX_URL_LENGTH} characters or fewer.`,
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      error: "Destination URL must be a valid http:// or https:// URL.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Only http:// and https:// destination URLs are allowed.",
    };
  }

  if (!parsed.hostname) {
    return { ok: false, error: "Destination URL must include a valid domain." };
  }

  return { ok: true, value: parsed.toString() };
}

export function validateSlug(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Short link slug must be a string." };
  }

  const normalized = raw.trim().toLowerCase();
  if (!SLUG_REGEX.test(normalized)) {
    return {
      ok: false,
      error:
        "Slug must be 3–48 characters using lowercase letters, numbers, and hyphens (cannot start or end with a hyphen).",
    };
  }

  if (RESERVED_SLUGS.has(normalized)) {
    return { ok: false, error: `The slug "${normalized}" is reserved.` };
  }

  return { ok: true, value: normalized };
}

export function validateHexColor(
  raw: unknown,
  fieldLabel: string,
): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: `${fieldLabel} must be a hex color.` };
  }
  const trimmed = raw.trim();
  if (!HEX_COLOR_REGEX.test(trimmed)) {
    return {
      ok: false,
      error: `${fieldLabel} must be a 6-digit hex color (e.g. #111827).`,
    };
  }
  return { ok: true, value: trimmed.toUpperCase() };
}

export function validateName(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Name must be a string." };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Name is required." };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      ok: false,
      error: `Name must be ${MAX_NAME_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateLabel(raw: unknown): ValidationResult<string> {
  if (typeof raw !== "string") {
    return { ok: false, error: "Print label must be a string." };
  }
  const trimmed = raw.trim();
  if (trimmed.length > MAX_LABEL_LENGTH) {
    return {
      ok: false,
      error: `Print label must be ${MAX_LABEL_LENGTH} characters or fewer.`,
    };
  }
  return { ok: true, value: trimmed };
}

export function validateCreateQrInput(
  body: unknown,
): ValidationResult<CreateQrInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const input = body as Record<string, unknown>;

  const name = validateName(input.name);
  if (!name.ok) return name;

  const targetUrl = validateTargetUrl(input.targetUrl);
  if (!targetUrl.ok) return targetUrl;

  let slug: string | undefined;
  if (input.slug !== undefined && input.slug !== "") {
    const slugResult = validateSlug(input.slug);
    if (!slugResult.ok) return slugResult;
    slug = slugResult.value;
  }

  let fgColor = "#111827";
  if (input.fgColor !== undefined) {
    const fgResult = validateHexColor(input.fgColor, "Foreground color");
    if (!fgResult.ok) return fgResult;
    fgColor = fgResult.value;
  }

  let bgColor = "#FFFFFF";
  if (input.bgColor !== undefined) {
    const bgResult = validateHexColor(input.bgColor, "Background color");
    if (!bgResult.ok) return bgResult;
    bgColor = bgResult.value;
  }

  let label = "";
  if (input.label !== undefined) {
    const labelResult = validateLabel(input.label);
    if (!labelResult.ok) return labelResult;
    label = labelResult.value;
  }

  return {
    ok: true,
    value: {
      name: name.value,
      targetUrl: targetUrl.value,
      slug,
      fgColor,
      bgColor,
      label,
    },
  };
}

export function validateUpdateQrInput(
  body: unknown,
): ValidationResult<UpdateQrInput> {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object." };
  }

  const input = body as Record<string, unknown>;
  const patch: UpdateQrInput = {};

  if (input.name !== undefined) {
    const name = validateName(input.name);
    if (!name.ok) return name;
    patch.name = name.value;
  }

  if (input.targetUrl !== undefined) {
    const targetUrl = validateTargetUrl(input.targetUrl);
    if (!targetUrl.ok) return targetUrl;
    patch.targetUrl = targetUrl.value;
  }

  if (input.slug !== undefined) {
    const slug = validateSlug(input.slug);
    if (!slug.ok) return slug;
    patch.slug = slug.value;
  }

  if (input.isActive !== undefined) {
    if (typeof input.isActive !== "boolean") {
      return { ok: false, error: "isActive must be a boolean." };
    }
    patch.isActive = input.isActive;
  }

  if (input.fgColor !== undefined) {
    const fgColor = validateHexColor(input.fgColor, "Foreground color");
    if (!fgColor.ok) return fgColor;
    patch.fgColor = fgColor.value;
  }

  if (input.bgColor !== undefined) {
    const bgColor = validateHexColor(input.bgColor, "Background color");
    if (!bgColor.ok) return bgColor;
    patch.bgColor = bgColor.value;
  }

  if (input.label !== undefined) {
    const label = validateLabel(input.label);
    if (!label.ok) return label;
    patch.label = label.value;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: "At least one field must be provided to update." };
  }

  return { ok: true, value: patch };
}
