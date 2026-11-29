import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  ChevronDown,
  Contrast,
  Ruler,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { PublicFooter, PublicHeader, type AppRoute } from "./PublicNav.tsx";

interface HelpPageProps {
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const STEPS = [
  {
    number: "01",
    title: "Create a Dynamic QR",
    visual: (
      <div className="flex items-center gap-2 font-mono text-xs bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-lg px-3 py-2 text-[var(--bg-forest)]">
        <span className="font-bold">/q/dinner-menu</span>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0" />
        <span className="text-[var(--ink-muted)] truncate">menu.pdf</span>
      </div>
    ),
    bullets: [
      "Open Dashboard → click New QR Code",
      "Add a name and destination URL",
      "Optional: pick a custom /q/ short link",
    ],
  },
  {
    number: "02",
    title: "Export for Print",
    visual: (
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[var(--bg-forest)] text-white">
          Vector SVG
        </span>
        <span className="font-mono text-xs font-bold px-2.5 py-1.5 rounded-lg bg-[var(--bg-lime)] text-[var(--bg-forest)] border border-[var(--bg-forest)]">
          2048px PNG
        </span>
        <span className="font-mono text-[11px] text-[var(--ink-muted)] ml-auto">
          ECC H
        </span>
      </div>
    ),
    bullets: [
      "Pick ink color & bottom banner label",
      "Use SVG for print shops, Canva & Illustrator",
      "Use 2048px PNG for menus & flyers",
    ],
  },
  {
    number: "03",
    title: "Edit URL Anytime",
    visual: (
      <div className="flex items-center gap-2 font-mono text-xs bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-lg px-3 py-2">
        <span className="line-through text-[var(--ink-muted)]">spring.pdf</span>
        <ArrowRight className="w-3.5 h-3.5 text-[var(--bg-forest)] shrink-0" />
        <span className="font-bold text-[var(--bg-forest)]">summer.pdf</span>
      </div>
    ),
    bullets: [
      "Click Change URL on any QR card",
      "Paste the new link and save",
      "Printed codes update immediately",
    ],
  },
  {
    number: "04",
    title: "Track Scan Counts",
    visual: (
      <div className="flex items-end justify-between bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-lg px-3 py-2">
        <div>
          <span className="font-display text-lg font-extrabold text-[var(--ink-primary)] leading-none">
            148
          </span>
          <span className="text-[11px] text-[var(--ink-muted)] ml-1.5">
            scans
          </span>
        </div>
        <div className="flex items-end gap-1 h-5" aria-hidden="true">
          <span className="w-1.5 h-2 rounded-xs bg-[var(--border-hairline)]" />
          <span className="w-1.5 h-3 rounded-xs bg-[var(--bg-forest)]/50" />
          <span className="w-1.5 h-2.5 rounded-xs bg-[var(--bg-forest)]/60" />
          <span className="w-1.5 h-4 rounded-xs bg-[var(--bg-forest)]/80" />
          <span className="w-1.5 h-5 rounded-xs bg-[var(--bg-forest)]" />
        </div>
      </div>
    ),
    bullets: [
      "View total scans on every card",
      "Spot trends with 14-day sparklines",
      "Zero cookies or personal tracking",
    ],
  },
];

const PRINT_TIPS = [
  {
    icon: Contrast,
    title: "High contrast",
    detail: "Dark ink on light paper only.",
  },
  {
    icon: Ruler,
    title: "Print size",
    detail: '1" min for menus · 3"+ for signs.',
  },
  {
    icon: ShieldCheck,
    title: "ECC Level H",
    detail: "30% smudge & scratch tolerance.",
  },
  {
    icon: Smartphone,
    title: "Test first",
    detail: "Scan with your phone before printing.",
  },
];

const FAQS = [
  {
    q: "Static vs. Dynamic QR — what's the difference?",
    a: "Static QR codes lock in one URL forever. Dynamic QR codes point to a permanent /q/ short link so you can change the destination anytime without reprinting.",
  },
  {
    q: "Do my QR codes ever expire?",
    a: "Never. They run on your own Cloudflare account with zero subscription ransom.",
  },
  {
    q: "SVG or 2048px PNG?",
    a: "Use Vector SVG for print shops, Canva, and Illustrator. Use 2048px PNG for Word, Google Docs, or social posts.",
  },
  {
    q: "Can I change the /q/ short link after printing?",
    a: "Don't change the short link after printing — only change the Destination URL so existing menus and flyers keep working.",
  },
  {
    q: "What happens when I pause a QR code?",
    a: "Scanners see a clean 'QR code paused' page until you resume it with one click.",
  },
  {
    q: "Do you track personal customer data?",
    a: "No. We only count aggregate scan totals — no cookies, no IP logs, no profiles.",
  },
];

export function HelpPage({ authenticated, onNavigate }: HelpPageProps) {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)] flex flex-col">
      <PublicHeader
        currentRoute="/help"
        authenticated={authenticated}
        onNavigate={onNavigate}
      />

      {/* Solid Deep Forest Header */}
      <div className="bg-[var(--bg-forest)] text-white py-10 sm:py-14">
        <div className="max-w-4xl mx-auto px-4 sm:px-6">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-lime)] mb-2.5">
            Help &amp; User Guide
          </p>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-white">
            How DynamicQR works
          </h1>
          <p className="text-sm sm:text-base text-white/75 mt-3 max-w-xl">
            Four quick steps to print once and edit destinations forever.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 sm:py-14">
        {/* 4 Visual Step Cards with Concise Bullets */}
        <section className="mb-14">
          <h2 className="text-2xl font-extrabold text-[var(--ink-primary)] mb-6">
            Step-by-step guide
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            {STEPS.map((step) => (
              <div
                key={step.number}
                className="block-3d block-3d-interactive rounded-2xl p-5 flex flex-col"
              >
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <span className="font-mono text-xs font-bold text-[var(--bg-forest)] bg-[var(--bg-lime)] border border-[var(--bg-forest)] px-2.5 py-0.5 rounded-full">
                    STEP {step.number}
                  </span>
                  <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                    {step.title}
                  </h3>
                </div>

                {/* Mini visual cue */}
                <div className="mb-4">{step.visual}</div>

                {/* Short scannable bullets */}
                <ul className="space-y-1.5 text-sm text-[var(--ink-secondary)]">
                  {step.bullets.map((bullet) => (
                    <li key={bullet} className="flex items-start gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-[var(--bg-forest)] shrink-0 mt-2" />
                      <span>{bullet}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Visual 4-Tile Print Checklist */}
        <section className="mb-14">
          <h2 className="text-xl font-extrabold text-[var(--ink-primary)] mb-4">
            Print checklist
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {PRINT_TIPS.map((tip) => {
              const Icon = tip.icon;
              return (
                <div
                  key={tip.title}
                  className="bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-2xl p-4"
                >
                  <div className="w-8 h-8 rounded-lg bg-[var(--bg-lime)] border border-[var(--bg-forest)] text-[var(--bg-forest)] flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-[var(--ink-primary)]">
                    {tip.title}
                  </div>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-snug">
                    {tip.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Tight FAQ Accordions */}
        <section className="mb-14">
          <h2 className="text-2xl font-extrabold text-[var(--ink-primary)] mb-4">
            Quick answers
          </h2>
          <div className="divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full py-4 flex items-center justify-between gap-4 text-left hover:text-[var(--bg-forest)] transition-colors"
                  >
                    <span className="text-sm sm:text-base font-bold text-[var(--ink-primary)]">
                      {item.q}
                    </span>
                    <motion.span
                      animate={{ rotate: isOpen ? 180 : 0 }}
                      transition={{ duration: 0.18, ease: EASE_OUT }}
                      className="text-[var(--bg-forest)] shrink-0"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: EASE_OUT }}
                        className="overflow-hidden"
                      >
                        <p className="pb-4 text-sm text-[var(--ink-secondary)] leading-relaxed">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* Compact Lime CTA */}
        <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] shadow-[6px_6px_0px_var(--bg-forest)] rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-extrabold text-[var(--bg-forest)]">
              Ready to print once?
            </h2>
            <p className="text-sm text-[var(--bg-forest)]/80 mt-0.5">
              Start free on the home page or open your dashboard.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate("/")}
              className="px-4 py-2.5 rounded-full bg-white border-[1.5px] border-[var(--bg-forest)] text-[var(--bg-forest)] text-sm font-bold whitespace-nowrap btn-press"
            >
              Free Generator
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(authenticated ? "/dashboard" : "/login")
              }
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full btn-forest text-sm whitespace-nowrap"
            >
              <span>{authenticated ? "Open Dashboard" : "Owner Sign In"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
