import { useMemo, useState, type FormEvent } from "react";
import { motion } from "motion/react";
import { AlertCircle, AlertTriangle, X } from "lucide-react";
import type {
  CreateQrInput,
  QrCodeWithStats,
  UpdateQrInput,
} from "../../shared/types.ts";
import { buildShortUrl, generatePrintSvg } from "../lib/qr-export.ts";

interface QrModalProps {
  mode: "create" | "edit";
  initial?: QrCodeWithStats;
  onClose: () => void;
  onCreate?: (input: CreateQrInput) => Promise<void>;
  onUpdate?: (id: string, patch: UpdateQrInput) => Promise<void>;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

const COLOR_PRESETS = [
  { name: "Classic Ink", fg: "#171513", bg: "#FFFFFF" },
  { name: "Forest Menu", fg: "#0F5C46", bg: "#FFFFFF" },
  { name: "Navy Realty", fg: "#1E3A8A", bg: "#FFFFFF" },
  { name: "Espresso", fg: "#451A03", bg: "#FFFBEB" },
  { name: "Burgundy", fg: "#7F1D1D", bg: "#FFFFFF" },
];

export function QrModal({
  mode,
  initial,
  onClose,
  onCreate,
  onUpdate,
}: QrModalProps) {
  const [name, setName] = useState(initial?.name ?? "");
  const [targetUrl, setTargetUrl] = useState(initial?.targetUrl ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [label, setLabel] = useState(initial?.label ?? "");
  const [fgColor, setFgColor] = useState(initial?.fgColor ?? "#171513");
  const [bgColor, setBgColor] = useState(initial?.bgColor ?? "#FFFFFF");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewSlug = slug.trim() || "your-link";
  const previewSvg = useMemo(
    () =>
      generatePrintSvg({
        url: buildShortUrl(previewSlug),
        fgColor,
        bgColor,
        label,
        includeFrame: true,
      }),
    [previewSlug, fgColor, bgColor, label],
  );

  const slugChanged =
    mode === "edit" &&
    initial &&
    slug.trim().toLowerCase() !== initial.slug.toLowerCase();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === "create" && onCreate) {
        await onCreate({
          name: name.trim(),
          targetUrl: targetUrl.trim(),
          slug: slug.trim() || undefined,
          fgColor,
          bgColor,
          label: label.trim(),
        });
      } else if (mode === "edit" && initial && onUpdate) {
        await onUpdate(initial.id, {
          name: name.trim(),
          targetUrl: targetUrl.trim(),
          slug: slug.trim().toLowerCase(),
          fgColor,
          bgColor,
          label: label.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save QR code.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18, ease: EASE_OUT }}
      className="fixed inset-0 z-50 bg-stone-950/45 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="qr-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-3xl shadow-xl overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
          <div>
            <h2
              id="qr-modal-title"
              className="text-lg font-semibold text-[var(--color-ink)]"
            >
              {mode === "create"
                ? "Create dynamic QR code"
                : `Edit "${initial?.name}"`}
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              {mode === "create"
                ? "Print the QR once — change the destination URL whenever you want."
                : "Updating the destination URL applies immediately to all printed copies."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-paper-2)] btn-press"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5">
          {/* Form fields */}
          <div className="md:col-span-3 p-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Name *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Dinner Menu, 42 Oak St Open House"
                className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20 focus:border-[var(--color-accent)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Destination URL *
              </label>
              <input
                type="url"
                required
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                placeholder="https://myrestaurant.com/menu.pdf"
                className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20 focus:border-[var(--color-accent)]"
              />
              <p className="text-[11px] text-[var(--color-ink-muted)] mt-1">
                Where customers land after scanning. Editable anytime.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Custom short link{" "}
                <span className="font-normal text-[var(--color-ink-muted)]">
                  (optional)
                </span>
              </label>
              <div className="flex items-center border border-[var(--color-border-strong)] rounded-xl overflow-hidden focus-within:ring-2 focus-within:ring-[var(--color-accent)]/20 focus-within:border-[var(--color-accent)]">
                <span className="px-3 py-2 text-xs font-mono text-[var(--color-ink-muted)] bg-[var(--color-paper)] border-r border-[var(--color-border)] shrink-0">
                  /q/
                </span>
                <input
                  type="text"
                  maxLength={48}
                  value={slug}
                  onChange={(e) =>
                    setSlug(
                      e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    )
                  }
                  placeholder="auto-generated if blank"
                  className="flex-1 px-3 py-2 text-sm font-mono bg-white focus:outline-none"
                />
              </div>
              {slugChanged && (
                <div className="mt-2 flex items-start gap-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    Changing the short link will break already-printed QR codes.
                    To update printed menus or flyers, only change the
                    Destination URL above.
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1">
                Print frame label{" "}
                <span className="font-normal text-[var(--color-ink-muted)]">
                  (optional)
                </span>
              </label>
              <input
                type="text"
                maxLength={40}
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g. SCAN FOR MENU"
                className="w-full px-3 py-2 text-sm bg-white border border-[var(--color-border-strong)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20 focus:border-[var(--color-accent)]"
              />
            </div>

            {/* Print colors */}
            <div>
              <label className="block text-xs font-medium text-[var(--color-ink-secondary)] mb-1.5">
                Print style
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => {
                      setFgColor(preset.fg);
                      setBgColor(preset.bg);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs whitespace-nowrap btn-press ${
                      fgColor.toUpperCase() === preset.fg &&
                      bgColor.toUpperCase() === preset.bg
                        ? "border-[var(--color-ink)] bg-[var(--color-paper-2)] font-semibold text-[var(--color-ink)]"
                        : "border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-paper)]"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-stone-300"
                      style={{ backgroundColor: preset.fg }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="flex items-center gap-2 text-xs text-[var(--color-ink-secondary)] border border-[var(--color-border)] rounded-xl px-3 py-1.5">
                  <input
                    type="color"
                    value={fgColor}
                    onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span>Ink: {fgColor}</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-[var(--color-ink-secondary)] border border-[var(--color-border)] rounded-xl px-3 py-1.5">
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent"
                  />
                  <span>Paper: {bgColor}</span>
                </label>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-paper)] text-sm font-medium whitespace-nowrap btn-press"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-[var(--color-ink)] hover:bg-stone-800 disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap btn-press"
              >
                {submitting
                  ? "Saving..."
                  : mode === "create"
                    ? "Create QR code"
                    : "Save changes"}
              </button>
            </div>
          </div>

          {/* Live print preview */}
          <div className="md:col-span-2 bg-[var(--color-paper)] border-t md:border-t-0 md:border-l border-[var(--color-border)] p-6 flex flex-col items-center justify-center">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-ink-muted)] mb-3">
              Live Print Preview
            </span>
            <motion.div
              key={`${fgColor}-${bgColor}`}
              initial={{ opacity: 0.78, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="w-52 max-w-full shadow-sm rounded-2xl overflow-hidden bg-white [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
              dangerouslySetInnerHTML={{ __html: previewSvg }}
            />
            <p className="text-[11px] text-[var(--color-ink-muted)] text-center mt-3 leading-relaxed">
              Error Correction Level <strong>H</strong> (30% damage tolerant)
              for reliable scanning on laminated menus and outdoor signs.
            </p>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}
