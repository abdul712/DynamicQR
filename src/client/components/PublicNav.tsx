import { ArrowRight, QrCode } from "lucide-react";
import { IS_CLOUD_EDITION } from "../lib/edition.ts";

export type AppRoute =
  | "/"
  | "/help"
  | "/about"
  | "/pricing"
  | "/privacy"
  | "/login"
  | "/dashboard";

interface PublicHeaderProps {
  currentRoute: AppRoute;
  authenticated: boolean;
  onNavigate: (route: AppRoute) => void;
}

export function PublicHeader({
  currentRoute,
  authenticated,
  onNavigate,
}: PublicHeaderProps) {
  const navLinks: Array<{ route: AppRoute; label: string }> = [
    { route: "/", label: "Home" },
    { route: "/help", label: "Help" },
    { route: "/about", label: "About" },
    ...(IS_CLOUD_EDITION ? [{ route: "/pricing" as AppRoute, label: "Pricing" }] : []),
  ];

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-[var(--border-hairline)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onNavigate("/")}
          className="flex items-center gap-2.5 text-left shrink-0 btn-press"
        >
          <div className="w-9 h-9 rounded-lg bg-[var(--bg-lime)] border-[1.5px] border-[var(--bg-forest)] text-[var(--bg-forest)] flex items-center justify-center">
            <QrCode className="w-5 h-5" />
          </div>
          <span className="font-display text-lg font-extrabold tracking-tight text-[var(--ink-primary)]">
            DynamicQR
          </span>
        </button>

        <nav className="flex items-center gap-1 sm:gap-2" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active = currentRoute === link.route;
            return (
              <button
                key={link.route}
                type="button"
                onClick={() => onNavigate(link.route)}
                className={`px-3.5 py-1.5 rounded-full text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-[var(--bg-subtle)] text-[var(--bg-forest)] font-bold"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] font-medium"
                }`}
              >
                {link.label}
              </button>
            );
          })}

          {authenticated ? (
            <button
              type="button"
              onClick={() => onNavigate("/dashboard")}
              className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-lime text-sm whitespace-nowrap"
            >
              <span>Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate("/login")}
              className="ml-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-lime text-sm whitespace-nowrap"
            >
              <span>Owner Sign In</span>
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}

interface PublicFooterProps {
  onNavigate: (route: AppRoute) => void;
}

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  return (
    <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-subtle)] py-10 mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[var(--ink-secondary)]">
        <div className="flex items-center gap-2.5">
          <div className="w-6 h-6 rounded-md bg-[var(--bg-lime)] border border-[var(--bg-forest)] text-[var(--bg-forest)] flex items-center justify-center">
            <QrCode className="w-3.5 h-3.5" />
          </div>
          <span className="font-display text-sm font-extrabold text-[var(--ink-primary)]">
            DynamicQR
          </span>
          <span className="text-[var(--ink-muted)]">
            · Print once, edit destination forever
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-5 font-medium">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="whitespace-nowrap hover:text-[var(--bg-forest)] transition-colors"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/help")}
            className="whitespace-nowrap hover:text-[var(--bg-forest)] transition-colors"
          >
            Help &amp; Guide
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/about")}
            className="whitespace-nowrap hover:text-[var(--bg-forest)] transition-colors"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/privacy")}
            className="whitespace-nowrap hover:text-[var(--bg-forest)] transition-colors"
          >
            Privacy
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/login")}
            className="whitespace-nowrap hover:text-[var(--bg-forest)] transition-colors"
          >
            Owner Sign In
          </button>
        </div>
      </div>
    </footer>
  );
}
