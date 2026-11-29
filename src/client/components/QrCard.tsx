import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Pause,
  Pencil,
  Play,
  Trash2,
} from "lucide-react";
import type { QrCodeWithStats } from "../../shared/types.ts";
import { buildShortUrl, generatePrintSvg } from "../lib/qr-export.ts";
import { Sparkline } from "./Sparkline.tsx";

interface QrCardProps {
  item: QrCodeWithStats;
  onEdit: (item: QrCodeWithStats) => void;
  onPrint: (item: QrCodeWithStats) => void;
  onQuickUpdateUrl: (id: string, targetUrl: string) => Promise<void>;
  onToggleActive: (item: QrCodeWithStats) => Promise<void>;
  onDelete: (item: QrCodeWithStats) => Promise<void>;
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

export function QrCard({
  item,
  onEdit,
  onPrint,
  onQuickUpdateUrl,
  onToggleActive,
  onDelete,
}: QrCardProps) {
  const [copied, setCopied] = useState(false);
  const [editingUrl, setEditingUrl] = useState(false);
  const [draftUrl, setDraftUrl] = useState(item.targetUrl);
  const [savingUrl, setSavingUrl] = useState(false);
  const [urlError, setUrlError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shortUrl = buildShortUrl(item.slug);

  const thumbSvg = useMemo(
    () =>
      generatePrintSvg({
        url: shortUrl,
        fgColor: item.fgColor,
        bgColor: item.bgColor,
        includeFrame: false,
      }),
    [shortUrl, item.fgColor, item.bgColor],
  );

  async function handleCopy() {
    await navigator.clipboard.writeText(shortUrl);
    setCopied(true);
    toast.success("Copied short link to clipboard");
    setTimeout(() => setCopied(false), 1800);
  }

  async function handleSaveUrl() {
    setUrlError(null);
    setSavingUrl(true);
    try {
      await onQuickUpdateUrl(item.id, draftUrl);
      setEditingUrl(false);
    } catch (err) {
      setUrlError(err instanceof Error ? err.message : "Invalid URL");
    } finally {
      setSavingUrl(false);
    }
  }

  async function handleToggle() {
    setBusy(true);
    try {
      await onToggleActive(item);
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (
      !window.confirm(
        `Delete "${item.name}"? Any printed QR codes using /q/${item.slug} will stop redirecting.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      await onDelete(item);
    } finally {
      setBusy(false);
    }
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      className={`card-tactile card-tactile-hover rounded-2xl p-4 sm:p-5 ${
        item.isActive ? "" : "opacity-80"
      }`}
    >
      <div className="flex flex-col sm:flex-row gap-4 sm:items-center">
        {/* Clickable QR thumbnail */}
        <button
          type="button"
          onClick={() => onPrint(item)}
          title="Open print-ready SVG/PNG download"
          className="w-20 h-20 sm:w-22 sm:h-22 shrink-0 rounded-xl border border-[var(--color-border)] p-1.5 bg-white hover:border-[var(--color-accent)] btn-press overflow-hidden flex items-center justify-center [&>svg]:w-full [&>svg]:h-full [&>svg]:block"
          dangerouslySetInnerHTML={{ __html: thumbSvg }}
        />

        {/* Main details */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-base font-semibold text-[var(--color-ink)] truncate">
              {item.name}
            </h3>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${
                item.isActive
                  ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)] border border-[var(--color-accent-border)]"
                  : "bg-[var(--color-paper-2)] text-[var(--color-ink-secondary)] border border-[var(--color-border)]"
              }`}
            >
              {item.isActive ? "Active" : "Paused"}
            </span>
            {item.label && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--color-paper-2)] text-[var(--color-ink-secondary)]">
                Label: {item.label}
              </span>
            )}
          </div>

          {/* Printed short URL */}
          <div className="mt-1.5 flex items-center gap-2 text-xs text-[var(--color-ink-muted)]">
            <span className="font-mono text-[var(--color-ink-secondary)] truncate">
              {shortUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[var(--color-paper-2)] text-[var(--color-ink-secondary)] shrink-0 btn-press"
              title="Copy short redirect link"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[var(--color-accent)]" />
                  <span className="text-[var(--color-accent)]">Copied</span>
                </>
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          {/* Editable destination URL */}
          <div className="mt-2.5">
            {editingUrl ? (
              <div className="space-y-1.5">
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                    placeholder="https://example.com/new-menu.pdf"
                    className="flex-1 text-xs px-3 py-1.5 bg-white border border-[var(--color-border-strong)] rounded-lg focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20 focus:border-[var(--color-accent)]"
                    autoFocus
                  />
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      disabled={savingUrl}
                      onClick={handleSaveUrl}
                      className="px-3 py-1.5 rounded-lg bg-[var(--color-accent)] hover:bg-[var(--color-accent-hover)] text-white text-xs font-medium whitespace-nowrap btn-press disabled:opacity-50"
                    >
                      {savingUrl ? "Saving..." : "Update URL"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingUrl(false);
                        setDraftUrl(item.targetUrl);
                        setUrlError(null);
                      }}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-paper)] text-xs whitespace-nowrap btn-press"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
                {urlError && (
                  <p className="text-xs text-red-600">{urlError}</p>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[var(--color-ink-muted)] shrink-0">
                  Points to:
                </span>
                <a
                  href={item.targetUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-accent)] hover:underline truncate flex items-center gap-1"
                >
                  <span className="truncate">{item.targetUrl}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setDraftUrl(item.targetUrl);
                    setEditingUrl(true);
                  }}
                  className="text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] underline underline-offset-2 shrink-0 ml-1 whitespace-nowrap"
                >
                  Change URL
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Scans + Sparkline */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-[var(--color-border)]/70 shrink-0">
          <div className="text-left sm:text-right">
            <div className="font-display text-lg font-semibold text-[var(--color-ink)] leading-none">
              {item.scanCount.toLocaleString()}
            </div>
            <div className="text-[11px] text-[var(--color-ink-muted)] mt-0.5">
              total scan{item.scanCount === 1 ? "" : "s"}
            </div>
          </div>
          <Sparkline points={item.dailyScans} />
        </div>
      </div>

      {/* Action bar */}
      <div className="mt-4 pt-3 border-t border-[var(--color-border)]/70 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onPrint(item)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--color-ink)] hover:bg-stone-800 text-white text-xs font-medium whitespace-nowrap btn-press"
        >
          <Download className="w-3.5 h-3.5" />
          Download SVG / PNG
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-paper)] text-[var(--color-ink-secondary)] text-xs font-medium whitespace-nowrap btn-press"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleToggle}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--color-border)] hover:bg-[var(--color-paper)] text-[var(--color-ink-secondary)] text-xs font-medium whitespace-nowrap btn-press disabled:opacity-50"
          >
            {item.isActive ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                Pause
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                Resume
              </>
            )}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleDelete}
            title="Delete QR code"
            className="inline-flex items-center justify-center p-1.5 rounded-lg border border-[var(--color-border)] hover:bg-red-50 hover:border-red-200 hover:text-red-700 text-[var(--color-ink-muted)] btn-press disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
