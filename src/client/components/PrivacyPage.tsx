import { Check, ShieldCheck, X } from "lucide-react";
import { PublicFooter, PublicHeader, type AppRoute } from "./PublicNav.tsx";

interface PrivacyPageProps {
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

const STORED = [
  "QR name, slug & destination URL",
  "Aggregate total & daily scan counts",
  "1 HttpOnly session cookie (owner only)",
  "15-min IP rate limit on failed logins",
];

const NEVER_COLLECTED = [
  "No scanner cookies or ad trackers",
  "No scanner IP addresses in D1",
  "No personal customer profiles",
  "No third-party data sharing",
];

export function PrivacyPage({ authenticated, onNavigate }: PrivacyPageProps) {
  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)] flex flex-col">
      <PublicHeader
        currentRoute="/privacy"
        authenticated={authenticated}
        onNavigate={onNavigate}
      />

      <div className="bg-[var(--bg-subtle)] border-b border-[var(--border-hairline)] py-10 sm:py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-forest)] mb-2">
            Privacy-First
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            Privacy Policy
          </h1>
          <p className="text-sm text-[var(--ink-secondary)] mt-2">
            Self-hosted on your Cloudflare account. Zero scanner tracking.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">
          <div className="block-3d rounded-2xl p-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--bg-forest)] bg-[var(--bg-lime)] border border-[var(--bg-forest)] px-2.5 py-0.5 rounded-full mb-4">
              <Check className="w-3.5 h-3.5" />
              What we store
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--ink-secondary)]">
              {STORED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <Check className="w-4 h-4 text-[var(--bg-forest)] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[var(--bg-subtle)] border-[1.5px] border-[var(--border-hairline)] rounded-2xl p-6">
            <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--ink-primary)] bg-white border border-[var(--border-hairline)] px-2.5 py-0.5 rounded-full mb-4">
              <X className="w-3.5 h-3.5" />
              What we never collect
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--ink-secondary)]">
              {NEVER_COLLECTED.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <X className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="flex items-start gap-3 bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-2xl p-5 text-sm text-[var(--ink-secondary)]">
          <ShieldCheck className="w-5 h-5 text-[var(--bg-forest)] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[var(--ink-primary)]">
              100% browser-side Home generator:
            </strong>{" "}
            URLs typed into the free generator on the Home page never leave your
            browser.
          </div>
        </div>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
