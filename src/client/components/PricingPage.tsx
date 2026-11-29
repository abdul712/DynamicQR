import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ArrowRight, Check, CheckCircle2, ExternalLink, X } from "lucide-react";
import {
  CHECKOUT_URLS,
  CLOUDFLARE_DEPLOY_URL,
  GITHUB_REPO_URL,
} from "../lib/edition.ts";
import { PublicFooter, PublicHeader, type AppRoute } from "./PublicNav.tsx";

interface PricingPageProps {
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

type PlanId = "setup-39" | "agency-79";

export function PricingPage({ authenticated, onNavigate }: PricingPageProps) {
  const [purchased, setPurchased] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<PlanId | null>(null);
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [domain, setDomain] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("purchased") === "true") {
      setPurchased(true);
      toast.success("Thank you for your purchase! Check your email for next steps.");
      window.history.replaceState({}, "", "/pricing");
    }
  }, []);

  function handlePlanAction(plan: PlanId) {
    const checkoutUrl =
      plan === "setup-39" ? CHECKOUT_URLS.setup : CHECKOUT_URLS.agency;
    if (checkoutUrl) {
      window.open(checkoutUrl, "_blank", "noopener,noreferrer");
      return;
    }
    setSelectedPlan(plan);
  }

  async function handleSubmitInquiry(e: FormEvent) {
    e.preventDefault();
    if (!selectedPlan) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          plan: selectedPlan,
          email,
          businessName,
          domain,
          notes,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error ?? "Could not submit request.");
      }
      toast.success("Request received! We'll reach out shortly.");
      setSelectedPlan(null);
      setEmail("");
      setBusinessName("");
      setDomain("");
      setNotes("");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)] flex flex-col">
      <PublicHeader
        currentRoute="/pricing"
        authenticated={authenticated}
        onNavigate={onNavigate}
      />

      <div className="bg-[var(--bg-forest)] text-white py-10 sm:py-14">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-lime)] mb-2.5">
            One-Time · Zero Subscriptions
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            Pay once. Own your QR codes forever.
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-xl">
            Self-host free for personal use, or pay once for Done-For-You setup
            or a Commercial Agency License.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-5xl mx-auto w-full px-4 sm:px-6 py-12 sm:py-16">
        {purchased && (
          <div className="mb-8 flex items-start gap-3 bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] rounded-2xl p-5 text-sm text-[var(--bg-forest)]">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <strong className="font-extrabold">Purchase confirmed!</strong>{" "}
              Thank you for supporting DynamicQR. Check your receipt email from
              Polar — we&apos;ll follow up shortly with your setup or license
              details.
            </div>
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
          {/* Tier 1: Personal Self-Hosted */}
          <div className="block-3d-subtle rounded-2xl p-6 flex flex-col">
            <span className="font-mono text-xs font-bold uppercase text-[var(--ink-muted)]">
              Personal Use Only
            </span>
            <h2 className="text-xl font-extrabold text-[var(--ink-primary)] mt-1">
              Self-Hosted
            </h2>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="font-display text-4xl font-extrabold text-[var(--ink-primary)]">
                $0
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                / own Cloudflare
              </span>
            </div>

            <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink-secondary)] flex-1">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Deploy to your own Cloudflare account</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Unlimited editable QR codes</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Vector SVG &amp; 2048px PNG export</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Personal, non-commercial license</span>
              </li>
            </ul>

            <div className="mt-6 space-y-2">
              <a
                href={CLOUDFLARE_DEPLOY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border-[1.5px] border-[var(--bg-forest)] text-[var(--bg-forest)] hover:bg-[var(--bg-subtle)] text-xs font-bold whitespace-nowrap btn-press"
              >
                <span>Deploy to Cloudflare</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="block text-center text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
              >
                View source on GitHub
              </a>
            </div>
          </div>

          {/* Tier 2: Done-For-You Setup (Featured) */}
          <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] shadow-[6px_6px_0px_var(--bg-forest)] rounded-2xl p-6 flex flex-col">
            <span className="font-mono text-xs font-extrabold uppercase text-[var(--bg-forest)]">
              Most Popular · 1-Time
            </span>
            <h2 className="text-xl font-extrabold text-[var(--bg-forest)] mt-1">
              Done-For-You Setup
            </h2>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-extrabold text-[var(--bg-forest)]">
                $39
              </span>
              <span className="text-xs font-bold text-[var(--bg-forest)]/80">
                one-time · $0/mo after
              </span>
            </div>

            <ul className="mt-6 space-y-2.5 text-sm font-medium text-[var(--bg-forest)] flex-1">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>We deploy directly into your Cloudflare account</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Custom domain setup (e.g. qr.mybistro.com)</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Commercial single-business license included</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 shrink-0 mt-0.5" />
                <span>First 5 print-ready SVG/PNG codes configured</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={() => handlePlanAction("setup-39")}
              className="mt-6 w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-full btn-forest text-xs whitespace-nowrap"
            >
              <span>
                {CHECKOUT_URLS.setup ? "Buy Setup ($39)" : "Request Setup ($39)"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Tier 3: Commercial / Agency License */}
          <div className="block-3d rounded-2xl p-6 flex flex-col">
            <span className="font-mono text-xs font-bold uppercase text-[var(--bg-forest)]">
              Print Shops &amp; Agencies
            </span>
            <h2 className="text-xl font-extrabold text-[var(--ink-primary)] mt-1">
              Agency License
            </h2>
            <div className="mt-4 flex items-baseline gap-1.5">
              <span className="font-display text-4xl font-extrabold text-[var(--ink-primary)]">
                $79
              </span>
              <span className="text-xs text-[var(--ink-muted)]">
                one-time license
              </span>
            </div>

            <ul className="mt-6 space-y-2.5 text-sm text-[var(--ink-secondary)] flex-1">
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Deploy for unlimited client businesses</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>White-label branding allowed for clients</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Lifetime source updates</span>
              </li>
              <li className="flex items-start gap-2">
                <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                <span>Written commercial license certificate</span>
              </li>
            </ul>

            <button
              type="button"
              onClick={() => handlePlanAction("agency-79")}
              className="mt-6 w-full inline-flex items-center justify-center gap-1.5 px-5 py-3 rounded-full btn-lime text-xs whitespace-nowrap"
            >
              <span>
                {CHECKOUT_URLS.agency
                  ? "Buy License ($79)"
                  : "Request License ($79)"}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </main>

      {/* Built-in Inquiry Modal (used when checkout URLs aren't configured yet) */}
      {selectedPlan && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="block-3d rounded-2xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] flex items-center justify-between">
              <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                {selectedPlan === "setup-39"
                  ? "Request Done-For-You Setup ($39)"
                  : "Request Agency License ($79)"}
              </h3>
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="p-1 rounded-lg hover:bg-white text-[var(--ink-muted)]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitInquiry} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-[var(--ink-primary)] mb-1">
                  Your email *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="owner@mybistro.com"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--ink-primary)] mb-1">
                  Business name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="Oak Street Bistro"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--ink-primary)] mb-1">
                  Domain (optional)
                </label>
                <input
                  type="text"
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                  placeholder="qr.mybistro.com"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[var(--ink-primary)] mb-1">
                  Notes (optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anything we should know about your setup?"
                  className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-full btn-lime text-sm disabled:opacity-50"
              >
                {submitting ? "Sending..." : "Submit Request"}
              </button>
            </form>
          </div>
        </div>
      )}

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
