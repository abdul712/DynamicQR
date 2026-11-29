import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  Download,
  FileCode2,
  Image as ImageIcon,
  X,
} from "lucide-react";
import type { QrCodeWithStats } from "../../shared/types.ts";
import {
  buildShortUrl,
  generatePrintPngBlob,
  generatePrintSvg,
  triggerDownload,
} from "../lib/qr-export.ts";

interface PrintModalProps {
  item: QrCodeWithStats;
  onClose: () => void;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function PrintModal({ item, onClose }: PrintModalProps) {
  const [includeFrame, setIncludeFrame] = useState(true);
  const [pngSize, setPngSize] = useState<1024 | 2048>(2048);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [copied, setCopied] = useState(false);

  const shortUrl = buildShortUrl(item.slug);

  const svgMarkup = useMemo(
    () =>
      generatePrintSvg({
        url: shortUrl,
        fgColor: item.fgColor,
        bgColor: item.bgColor,
        label: item.label,
        includeFrame,
      }),
    [shortUrl, item.fgColor, item.bgColor, item.label, includeFrame],
  );

  function handleDownloadSvg() {
    const blob = new Blob([svgMarkup], {
      type: "image/svg+xml;charset=utf-8",
    });
    triggerDownload(blob, `${item.slug}-print.svg`);
    toast.success(`Downloaded ${item.slug}-print.svg`);
  }

  async function handleDownloadPng() {
    setDownloadingPng(true);
    try {
      const blob = await generatePrintPngBlob(
        {
          url: shortUrl,
          fgColor: item.fgColor,
          bgColor: item.bgColor,
          label: item.label,
          includeFrame,
        },
        pngSize,
      );
      triggerDownload(blob, `${item.slug}-${pngSize}px.png`);
      toast.success(`Downloaded ${item.slug}-${pngSize}px.png`);
    } catch {
      toast.error("Failed to render PNG.");
    } finally {
      setDownloadingPng(false);
    }
  }

  async function handleCopyShortUrl() {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    toast.success("Copied short link to clipboard");
    setTimeout(() => setCopied(false), 1800);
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
      aria-labelledby="print-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 6 }}
        transition={{ duration: 0.22, ease: EASE_OUT }}
        className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl w-full max-w-xl shadow-xl overflow-hidden my-auto"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--color-border)]">
          <div>
            <h2
              id="print-modal-title"
              className="text-lg font-semibold text-[var(--color-ink)]"
            >
              Print-ready export — {item.name}
            </h2>
            <p className="text-xs text-[var(--color-ink-muted)] mt-0.5">
              High-durability vector SVG &amp; crisp PNG with zero expiration.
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

        <div className="p-5 sm:p-6 flex flex-col items-center">
          <motion.div
            key={String(includeFrame)}
            initial={{ opacity: 0.78, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.2, ease: EASE_OUT }}
            className="w-48 sm:w-52 max-w-full rounded-2xl shadow-sm overflow-hidden bg-white border border-[var(--color-border)] [&>svg]:w-full [&>svg]:h-auto [&>svg]:block"
            dangerouslySetInnerHTML={{ __html: svgMarkup }}
          />

          <div className="mt-4 flex items-center gap-2 text-xs text-[var(--color-ink-secondary)] bg-[var(--color-paper)] border border-[var(--color-border)] rounded-xl px-3 py-1.5 max-w-full">
            <span className="font-mono truncate">{shortUrl}</span>
            <button
              type="button"
              onClick={handleCopyShortUrl}
              className="text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] shrink-0 btn-press"
              title="Copy short link"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-[var(--color-accent)]" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Export options */}
          <div className="mt-5 w-full flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-[var(--color-paper)] border border-[var(--color-border)] text-xs">
            <label className="inline-flex items-center gap-2 text-[var(--color-ink-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={includeFrame}
                onChange={(e) => setIncludeFrame(e.target.checked)}
                className="rounded border-[var(--color-border-strong)] accent-[var(--color-accent)]"
              />
              Include rounded print border
            </label>

            <div className="flex items-center gap-1.5">
              <span className="text-[var(--color-ink-muted)]">PNG size:</span>
              <button
                type="button"
                onClick={() => setPngSize(1024)}
                className={`px-2 py-0.5 rounded-md border whitespace-nowrap btn-press ${
                  pngSize === 1024
                    ? "bg-[var(--color-ink)] text-white border-[var(--color-ink)]"
                    : "bg-white text-[var(--color-ink-secondary)] border-[var(--color-border)]"
                }`}
              >
                1024px
              </button>
              <button
                type="button"
                onClick={() => setPngSize(2048)}
                className={`px-2 py-0.5 rounded-md border whitespace-nowrap btn-press ${
                  pngSize === 2048
                    ? "bg-[var(--color-ink)] text-white border-[var(--color-ink)]"
                    : "bg-white text-[var(--color-ink-secondary)] border-[var(--color-border)]"
                }`}
              >
                2048px (Print)
              </button>
            </div>
          </div>

          {/* Primary downloads */}
          <div className="mt-4 w-full grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--color-ink)] hover:bg-stone-800 text-white text-sm font-medium whitespace-nowrap btn-press"
            >
              <FileCode2 className="w-4 h-4" />
              Download Vector SVG
            </button>

            <button
              type="button"
              disabled={downloadingPng}
              onClick={handleDownloadPng}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] disabled:opacity-50 text-white text-sm font-medium whitespace-nowrap btn-press"
            >
              {downloadingPng ? (
                <span>Rendering PNG...</span>
              ) : (
                <>
                  <ImageIcon className="w-4 h-4" />
                  Download {pngSize}px PNG
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-[11px] text-[var(--color-ink-muted)] text-center flex items-center gap-1">
            <Download className="w-3 h-3 shrink-0" />
            Use SVG for print shops, Illustrator &amp; Canva. Use 2048px PNG for
            menus &amp; flyers.
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
