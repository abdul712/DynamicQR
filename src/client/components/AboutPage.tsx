import { ArrowRight, Check, X } from "lucide-react";
import { PublicFooter, PublicHeader, type AppRoute } from "./PublicNav.tsx";

interface AboutPageProps {
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

const COMPARISON = [
  {
    feature: "Domain & data ownership",
    saas: "Third-party lock-in",
    dynamicqr: "Your own Cloudflare account",
  },
  {
    feature: "Edit URL after printing",
    saas: "Plan-gated",
    dynamicqr: "Built-in forever",
  },
  {
    feature: "Link permanence",
    saas: "Can expire or lock",
    dynamicqr: "Never expires",
  },
  {
    feature: "Vector SVG & 2048px PNG",
    saas: "Often restricted",
    dynamicqr: "Included for every code",
  },
  {
    feature: "Scan analytics",
    saas: "Heavy trackers & bloat",
    dynamicqr: "Simple cookie-free counts",
  },
];

export function AboutPage({ authenticated, onNavigate }: AboutPageProps) {
  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)] flex flex-col">
      <PublicHeader
        currentRoute="/about"
        authenticated={authenticated}
        onNavigate={onNavigate}
      />

      <div className="bg-[var(--bg-forest)] text-white py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-lime)] mb-2.5">
            Self-Hosted · Zero Expiration
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Why DynamicQR
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-xl">
            Editable links + basic scan counts on your own infrastructure.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        {/* Visual 3-Feature Strip */}
        <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
          <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] rounded-2xl p-4">
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--bg-forest)]">
              100%
            </div>
            <div className="text-xs font-bold text-[var(--bg-forest)]/80 mt-0.5">
              Owner-controlled
            </div>
          </div>
          <div className="bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-2xl p-4">
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
              302
            </div>
            <div className="text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
              Instant edge edits
            </div>
          </div>
          <div className="bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-2xl p-4">
            <div className="font-display text-2xl sm:text-3xl font-extrabold text-[var(--ink-primary)]">
              ∞
            </div>
            <div className="text-xs font-semibold text-[var(--ink-muted)] mt-0.5">
              Zero expiration
            </div>
          </div>
        </div>

        {/* Comparison Table */}
        <section className="block-3d rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[var(--border-hairline)] bg-[var(--bg-subtle)]">
            <h2 className="text-base font-extrabold text-[var(--ink-primary)]">
              Self-Hosted DynamicQR vs. Hosted QR Platforms
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                  <th className="px-6 py-3 font-bold">Capability</th>
                  <th className="px-6 py-3 font-bold">Typical QR Platform</th>
                  <th className="px-6 py-3 font-bold text-[var(--bg-forest)] bg-[var(--bg-lime)]/35">
                    DynamicQR
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {COMPARISON.map((row) => (
                  <tr key={row.feature}>
                    <td className="px-6 py-3.5 font-semibold text-[var(--ink-primary)]">
                      {row.feature}
                    </td>
                    <td className="px-6 py-3.5 text-[var(--ink-muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <X className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        {row.saas}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-[var(--bg-forest)] font-bold bg-[var(--bg-lime)]/20">
                      <span className="inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0" />
                        {row.dynamicqr}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("/help")}
            className="px-5 py-2.5 rounded-full border-[1.5px] border-[var(--border-hairline)] hover:border-[var(--bg-forest)] bg-white text-[var(--ink-primary)] text-sm font-semibold whitespace-nowrap btn-press"
          >
            Help Guide
          </button>
          <button
            type="button"
            onClick={() => onNavigate(authenticated ? "/dashboard" : "/login")}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-lime text-sm whitespace-nowrap"
          >
            <span>{authenticated ? "Open Dashboard" : "Owner Sign In"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
