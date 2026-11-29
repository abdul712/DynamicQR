import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";
import {
  ArrowRight,
  Check,
  FileCode2,
  Image as ImageIcon,
  MapPin,
  Store,
  UtensilsCrossed,
} from "lucide-react";
import {
  generatePrintPngBlob,
  generatePrintSvg,
  triggerDownload,
} from "../lib/qr-export.ts";
import { PublicFooter, PublicHeader, type AppRoute } from "./PublicNav.tsx";

interface HomePageProps {
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const PRESETS = [
  { name: "Forest", fg: "#163300", bg: "#FFFFFF" },
  { name: "Black", fg: "#0E0F0C", bg: "#FFFFFF" },
  { name: "Cobalt", fg: "#1E3A8A", bg: "#FFFFFF" },
  { name: "Espresso", fg: "#451A03", bg: "#FFFBEB" },
];

const DEMO_SEASONS = [
  {
    id: "spring",
    label: "Spring Menu",
    url: "https://bistro-oak.com/menus/spring.pdf",
    note: "Printed once in March.",
  },
  {
    id: "summer",
    label: "Summer Patio",
    url: "https://bistro-oak.com/menus/summer.pdf",
    note: "Updated in 5 seconds — no reprint.",
  },
  {
    id: "holiday",
    label: "Holiday Specials",
    url: "https://bistro-oak.com/events/holiday",
    note: "Instant edge 302 redirect.",
  },
];

const USE_CASES = [
  {
    num: "01",
    icon: UtensilsCrossed,
    title: "Restaurants & Cafes",
    bullets: ["Swap seasonal menu PDFs", "Keep laminated table tents"],
  },
  {
    num: "02",
    icon: MapPin,
    title: "Realtors & Open Houses",
    bullets: ["Reuse yard-sign riders", "Point to the next listing"],
  },
  {
    num: "03",
    icon: Store,
    title: "Local Shops & Events",
    bullets: ["Track flyer & poster scans", "Zero cookies or expiration"],
  },
];

export function HomePage({ authenticated, onNavigate }: HomePageProps) {
  const [demoUrl, setDemoUrl] = useState("https://example.com/menu");
  const [label, setLabel] = useState("SCAN FOR MENU");
  const [fgColor, setFgColor] = useState("#163300");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [includeFrame, setIncludeFrame] = useState(true);
  const [downloadingPng, setDownloadingPng] = useState(false);

  const [activeSeason, setActiveSeason] = useState(DEMO_SEASONS[0]);

  const safePreviewUrl = demoUrl.trim() || "https://example.com/menu";

  const svgMarkup = useMemo(
    () =>
      generatePrintSvg({
        url: safePreviewUrl,
        fgColor,
        bgColor,
        label,
        includeFrame,
      }),
    [safePreviewUrl, fgColor, bgColor, label, includeFrame],
  );

  const demoFixedQrSvg = useMemo(
    () =>
      generatePrintSvg({
        url: `${window.location.origin}/q/table-menu`,
        fgColor: "#163300",
        bgColor: "#FFFFFF",
        label: "TABLE MENU",
        includeFrame: true,
      }),
    [],
  );

  function handleDownloadSvg() {
    const blob = new Blob([svgMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });
    triggerDownload(blob, "dynamicqr-print.svg");
    toast.success("Downloaded Vector SVG");
  }

  async function handleDownloadPng() {
    setDownloadingPng(true);
    try {
      const blob = await generatePrintPngBlob(
        {
          url: safePreviewUrl,
          fgColor,
          bgColor,
          label,
          includeFrame,
        },
        2048,
      );
      triggerDownload(blob, "dynamicqr-2048px.png");
      toast.success("Downloaded 2048px PNG");
    } catch {
      toast.error("Could not render PNG.");
    } finally {
      setDownloadingPng(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-[var(--ink-primary)] flex flex-col">
      <PublicHeader
        currentRoute="/"
        authenticated={authenticated}
        onNavigate={onNavigate}
      />

      <main className="flex-1">
        {/* Band 1: Crisp White Hero + Solid Signal-Lime 3D Studio */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-10 pb-16 sm:pt-16 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 min-w-0">
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: EASE_OUT }}
              >
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-forest)] mb-4">
                  Self-Hosted · Zero Expiration
                </p>

                <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-[var(--ink-primary)] leading-[1.03] [overflow-wrap:anywhere]">
                  Print your QR once. Edit the link forever.
                </h1>

                <p className="mt-5 text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-md">
                  Editable menu &amp; flyer QR codes with simple scan counts —
                  hosted on your own Cloudflare account.
                </p>

                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(authenticated ? "/dashboard" : "/login")
                    }
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full btn-lime text-sm whitespace-nowrap"
                  >
                    <span>
                      {authenticated ? "Open Dashboard" : "Manage Dynamic QR"}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate("/help")}
                    className="inline-flex items-center gap-1.5 px-5 py-3.5 rounded-full border-[1.5px] border-[var(--border-hairline)] hover:border-[var(--bg-forest)] bg-white text-[var(--ink-primary)] text-sm font-semibold whitespace-nowrap btn-press"
                  >
                    <span>How it works</span>
                  </button>
                </div>

                {/* Crisp hairline spec bar */}
                <div className="mt-10 pt-6 border-t border-[var(--border-hairline)] grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="font-bold text-[var(--ink-primary)] text-sm">
                      Self-hosted
                    </div>
                    <div className="text-[var(--ink-muted)] mt-0.5">
                      Your Cloudflare
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-[var(--ink-primary)] text-sm">
                      SVG + PNG
                    </div>
                    <div className="text-[var(--ink-muted)] mt-0.5">
                      2048px print
                    </div>
                  </div>
                  <div>
                    <div className="font-bold text-[var(--ink-primary)] text-sm">
                      Zero cookies
                    </div>
                    <div className="text-[var(--ink-muted)] mt-0.5">
                      Basic counts
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>

            {/* Right: Signal-Lime 3D QR Studio */}
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.08, ease: EASE_OUT }}
              className="lg:col-span-6 min-w-0"
            >
              <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] rounded-3xl p-4 sm:p-6">
                <div className="flex items-center justify-between gap-2 mb-3 px-1">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[var(--bg-forest)]">
                    Free Print-Ready Generator
                  </span>
                  <span className="text-[11px] font-bold text-[var(--bg-forest)]">
                    No signup
                  </span>
                </div>

                <div className="block-3d rounded-2xl overflow-hidden">
                  <div className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                    <div className="sm:col-span-7 space-y-3.5 min-w-0">
                      <div>
                        <label
                          htmlFor="studio-url"
                          className="block text-xs font-bold text-[var(--ink-primary)] mb-1"
                        >
                          URL
                        </label>
                        <input
                          id="studio-url"
                          type="url"
                          value={demoUrl}
                          onChange={(e) => setDemoUrl(e.target.value)}
                          placeholder="https://myrestaurant.com/menu.pdf"
                          className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)] transition-colors"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="studio-label"
                          className="block text-xs font-bold text-[var(--ink-primary)] mb-1"
                        >
                          Print banner
                        </label>
                        <input
                          id="studio-label"
                          type="text"
                          maxLength={40}
                          value={label}
                          onChange={(e) => setLabel(e.target.value)}
                          placeholder="SCAN FOR MENU"
                          className="w-full px-3 py-2 text-sm bg-[var(--bg-subtle)] border border-[var(--border-hairline)] rounded-xl focus:outline-none focus:bg-white focus:border-[var(--bg-forest)] transition-colors"
                        />
                      </div>

                      <div>
                        <span className="block text-xs font-bold text-[var(--ink-primary)] mb-1.5">
                          Ink
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {PRESETS.map((preset) => {
                            const selected =
                              fgColor === preset.fg && bgColor === preset.bg;
                            return (
                              <button
                                key={preset.name}
                                type="button"
                                onClick={() => {
                                  setFgColor(preset.fg);
                                  setBgColor(preset.bg);
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs whitespace-nowrap btn-press ${
                                  selected
                                    ? "border-[var(--bg-forest)] bg-[var(--bg-lime)] font-bold text-[var(--bg-forest)]"
                                    : "border-[var(--border-hairline)] bg-white text-[var(--ink-secondary)] hover:border-[var(--bg-forest)]"
                                }`}
                              >
                                <span
                                  className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: preset.fg }}
                                />
                                {preset.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)] cursor-pointer pt-0.5">
                        <input
                          type="checkbox"
                          checked={includeFrame}
                          onChange={(e) => setIncludeFrame(e.target.checked)}
                          className="rounded border-stone-400 accent-[var(--bg-forest)]"
                        />
                        Print border
                      </label>
                    </div>

                    <div className="sm:col-span-5 flex flex-col items-center">
                      <motion.div
                        key={`${fgColor}-${bgColor}-${includeFrame}`}
                        initial={{ opacity: 0.78, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.18, ease: EASE_OUT }}
                        className="w-40 max-w-full rounded-xl overflow-hidden bg-white border border-[var(--border-hairline)] [&_svg]:w-full [&_svg]:h-auto [&_svg]:block"
                        dangerouslySetInnerHTML={{ __html: svgMarkup }}
                      />
                      <span className="mt-2 text-[11px] font-mono text-[var(--ink-muted)]">
                        ECC Level H
                      </span>
                    </div>
                  </div>

                  <div className="px-5 py-3.5 bg-[var(--bg-subtle)] border-t border-[var(--border-hairline)] grid grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={handleDownloadSvg}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full btn-forest text-xs whitespace-nowrap"
                    >
                      <FileCode2 className="w-3.5 h-3.5" />
                      Vector SVG
                    </button>
                    <button
                      type="button"
                      disabled={downloadingPng}
                      onClick={handleDownloadPng}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-full btn-lime text-xs whitespace-nowrap disabled:opacity-50"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      {downloadingPng ? "Rendering..." : "2048px PNG"}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Band 2: Full-Bleed Deep Forest Interactive Demo */}
        <section className="bg-[var(--bg-forest)] text-white py-16 sm:py-22">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--bg-lime)] mb-3">
                  Interactive Demo
                </p>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white leading-[1.08]">
                  Same printed square. New destination.
                </h2>
                <p className="text-sm sm:text-base text-white/75 mt-3">
                  Click a season — the printed code never changes.
                </p>

                <div className="mt-6 flex flex-wrap gap-2">
                  {DEMO_SEASONS.map((season) => {
                    const isSelected = activeSeason.id === season.id;
                    return (
                      <button
                        key={season.id}
                        type="button"
                        onClick={() => setActiveSeason(season)}
                        className={`px-4 py-2 rounded-full text-xs font-bold whitespace-nowrap btn-press border-[1.5px] transition-colors ${
                          isSelected
                            ? "bg-[var(--bg-lime)] text-[var(--bg-forest)] border-[var(--bg-lime)]"
                            : "bg-transparent text-white border-white/25 hover:border-[var(--bg-lime)]"
                        }`}
                      >
                        {season.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="block-3d-on-forest rounded-2xl p-5 sm:p-7">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                    <div className="sm:col-span-4 flex flex-col items-center">
                      <div className="w-36 max-w-full rounded-xl overflow-hidden bg-white p-1.5 [&_svg]:w-full [&_svg]:h-auto [&_svg]:block">
                        <div
                          dangerouslySetInnerHTML={{ __html: demoFixedQrSvg }}
                        />
                      </div>
                      <span className="mt-2.5 font-mono text-[11px] text-[var(--bg-lime)]">
                        /q/table-menu
                      </span>
                    </div>

                    <div className="sm:col-span-8 min-w-0">
                      <div className="bg-[var(--bg-forest)] border border-white/15 rounded-xl p-4 sm:p-5">
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                            HTTP 302 Target
                          </span>
                          <span className="text-[11px] font-bold text-[var(--bg-forest)] bg-[var(--bg-lime)] px-2.5 py-0.5 rounded-full">
                            {activeSeason.label}
                          </span>
                        </div>

                        <div className="min-h-[68px] flex flex-col justify-center">
                          <AnimatePresence mode="popLayout" initial={false}>
                            <motion.div
                              key={activeSeason.id}
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.18, ease: EASE_OUT }}
                            >
                              <div className="font-mono text-xs sm:text-sm text-white bg-black/25 border border-white/15 rounded-lg px-3 py-2.5 truncate">
                                {activeSeason.url}
                              </div>
                              <p className="text-xs text-white/75 mt-2.5">
                                {activeSeason.note}
                              </p>
                            </motion.div>
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Band 3: Visual Asymmetric Editorial Split */}
        <section className="py-16 sm:py-22 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              <div className="lg:col-span-5">
                <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] shadow-[6px_6px_0px_var(--bg-forest)] rounded-2xl p-7">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[var(--bg-forest)] mb-2">
                    Zero Expiration Ransom
                  </p>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--bg-forest)] leading-tight">
                    You own the domain. You own the codes.
                  </h2>
                  <ul className="mt-4 space-y-2 text-sm font-semibold text-[var(--bg-forest)]">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      Runs on your own Cloudflare account
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      Links never expire or deactivate
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 shrink-0" />
                      Full control over your data
                    </li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => onNavigate("/about")}
                    className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-full btn-forest text-xs whitespace-nowrap"
                  >
                    <span>Why self-host</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 divide-y divide-[var(--border-hairline)] border-t border-b border-[var(--border-hairline)]">
                {USE_CASES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.num}
                      className="py-5 sm:py-6 flex items-start gap-4"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-hairline)] text-[var(--bg-forest)] flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[var(--ink-muted)]">
                            {item.num}
                          </span>
                          <h3 className="text-base font-extrabold text-[var(--ink-primary)]">
                            {item.title}
                          </h3>
                        </div>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {item.bullets.map((b) => (
                            <span
                              key={b}
                              className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] bg-[var(--bg-subtle)] border border-[var(--border-hairline)] px-2.5 py-1 rounded-full"
                            >
                              <Check className="w-3 h-3 text-[var(--bg-forest)]" />
                              {b}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter onNavigate={onNavigate} />
    </div>
  );
}
