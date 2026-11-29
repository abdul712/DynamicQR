import { describe, expect, it } from "vitest";
import {
  validateCreateQrInput,
  validateHexColor,
  validateSlug,
  validateTargetUrl,
  validateUpdateQrInput,
} from "../src/shared/validation.ts";

describe("validateTargetUrl", () => {
  it("accepts valid http and https URLs", () => {
    expect(validateTargetUrl("https://bistro.example.com/menu.pdf")).toEqual({
      ok: true,
      value: "https://bistro.example.com/menu.pdf",
    });
    expect(validateTargetUrl("http://localhost:3000/test")).toEqual({
      ok: true,
      value: "http://localhost:3000/test",
    });
  });

  it("rejects dangerous protocols like javascript: and data:", () => {
    expect(validateTargetUrl("javascript:alert(1)").ok).toBe(false);
    expect(validateTargetUrl("data:text/html,<script>alert(1)</script>").ok).toBe(false);
    expect(validateTargetUrl("ftp://files.example.com/menu.pdf").ok).toBe(false);
  });

  it("rejects empty or overly long URLs", () => {
    expect(validateTargetUrl("").ok).toBe(false);
    expect(validateTargetUrl("   ").ok).toBe(false);
    expect(
      validateTargetUrl(`https://example.com/${"a".repeat(2050)}`).ok,
    ).toBe(false);
  });
});

describe("validateSlug", () => {
  it("normalizes and accepts valid slugs", () => {
    expect(validateSlug("Dinner-Menu-2026")).toEqual({
      ok: true,
      value: "dinner-menu-2026",
    });
  });

  it("rejects reserved slugs and malformed edges", () => {
    expect(validateSlug("api").ok).toBe(false);
    expect(validateSlug("health").ok).toBe(false);
    expect(validateSlug("-leading").ok).toBe(false);
    expect(validateSlug("trailing-").ok).toBe(false);
    expect(validateSlug("ab").ok).toBe(false);
    expect(validateSlug("bad slug!").ok).toBe(false);
  });
});

describe("validateHexColor", () => {
  it("normalizes valid 6-digit hex colors", () => {
    expect(validateHexColor("#064e3b", "Ink")).toEqual({
      ok: true,
      value: "#064E3B",
    });
  });

  it("rejects non-6-digit hex colors", () => {
    expect(validateHexColor("#fff", "Ink").ok).toBe(false);
    expect(validateHexColor("red", "Ink").ok).toBe(false);
  });
});

describe("validateCreateQrInput & validateUpdateQrInput", () => {
  it("applies safe defaults on create", () => {
    const res = validateCreateQrInput({
      name: "Patio Menu",
      targetUrl: "https://cafe.example.com/patio",
    });
    expect(res).toEqual({
      ok: true,
      value: {
        name: "Patio Menu",
        targetUrl: "https://cafe.example.com/patio",
        slug: undefined,
        fgColor: "#111827",
        bgColor: "#FFFFFF",
        label: "",
      },
    });
  });

  it("rejects empty update payloads", () => {
    expect(validateUpdateQrInput({}).ok).toBe(false);
  });

  it("accepts partial updates", () => {
    expect(
      validateUpdateQrInput({
        targetUrl: "https://cafe.example.com/fall-menu",
        isActive: false,
      }),
    ).toEqual({
      ok: true,
      value: {
        targetUrl: "https://cafe.example.com/fall-menu",
        isActive: false,
      },
    });
  });
});
