import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import { Toaster, toast } from "sonner";
import {
  AlertCircle,
  HelpCircle,
  LogOut,
  Plus,
  QrCode,
  RefreshCw,
  Search,
} from "lucide-react";
import type {
  CreateQrInput,
  DashboardStats,
  QrCodeWithStats,
  UpdateQrInput,
} from "../shared/types.ts";
import { api, ApiClientError } from "./lib/api.ts";
import { AboutPage } from "./components/AboutPage.tsx";
import { HelpPage } from "./components/HelpPage.tsx";
import { HomePage } from "./components/HomePage.tsx";
import { LoginScreen } from "./components/LoginScreen.tsx";
import { PricingPage } from "./components/PricingPage.tsx";
import { PrintModal } from "./components/PrintModal.tsx";
import { PrivacyPage } from "./components/PrivacyPage.tsx";
import type { AppRoute } from "./components/PublicNav.tsx";
import { QrCard } from "./components/QrCard.tsx";
import { QrModal } from "./components/QrModal.tsx";
import { StatsBar } from "./components/StatsBar.tsx";
import { IS_CLOUD_EDITION } from "./lib/edition.ts";

const EMPTY_STATS: DashboardStats = {
  totalCodes: 0,
  activeCodes: 0,
  totalScans: 0,
  scansLast7Days: 0,
};

function parseRoute(pathname: string): AppRoute {
  const clean = pathname.replace(/\/+$/, "") || "/";
  if (clean === "/help") return "/help";
  if (clean === "/about") return "/about";
  if (clean === "/pricing" && IS_CLOUD_EDITION) return "/pricing";
  if (clean === "/privacy") return "/privacy";
  if (clean === "/login") return "/login";
  if (clean === "/dashboard") return "/dashboard";
  return "/";
}

export function App() {
  const [route, setRoute] = useState<AppRoute>(() =>
    parseRoute(window.location.pathname),
  );
  const [authState, setAuthState] = useState<
    "loading" | "unconfigured" | "unauthenticated" | "authenticated"
  >("loading");
  const [items, setItems] = useState<QrCodeWithStats[]>([]);
  const [stats, setStats] = useState<DashboardStats>(EMPTY_STATS);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<QrCodeWithStats | null>(null);
  const [printingItem, setPrintingItem] = useState<QrCodeWithStats | null>(null);

  const navigate = useCallback((nextRoute: AppRoute) => {
    if (window.location.pathname !== nextRoute) {
      window.history.pushState({}, "", nextRoute);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(parseRoute(window.location.pathname));
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setError(null);
    try {
      const [listRes, statsRes] = await Promise.all([
        api.listQrCodes(),
        api.getStats(),
      ]);
      setItems(listRes.items);
      setStats(statsRes);
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        setAuthState("unauthenticated");
        return;
      }
      setError(
        err instanceof Error ? err.message : "Failed to load QR codes.",
      );
    } finally {
      setLoadingData(false);
    }
  }, []);

  const checkAuth = useCallback(async () => {
    try {
      const status = await api.getAuthStatus();
      if (!status.configured) {
        setAuthState("unconfigured");
      } else if (!status.authenticated) {
        setAuthState("unauthenticated");
      } else {
        setAuthState("authenticated");
        await loadDashboard();
      }
    } catch {
      setError("Could not reach the DynamicQR backend.");
      setAuthState("unauthenticated");
    }
  }, [loadDashboard]);

  useEffect(() => {
    void checkAuth();
  }, [checkAuth]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.slug.toLowerCase().includes(q) ||
        item.targetUrl.toLowerCase().includes(q),
    );
  }, [items, query]);

  async function handleCreate(input: CreateQrInput) {
    const { item } = await api.createQrCode(input);
    setItems((prev) => [item, ...prev]);
    const nextStats = await api.getStats();
    setStats(nextStats);
    setPrintingItem(item);
    toast.success(`Created "${item.name}"`);
  }

  async function handleUpdate(id: string, patch: UpdateQrInput) {
    const { item } = await api.updateQrCode(id, patch);
    setItems((prev) =>
      prev.map((existing) => (existing.id === id ? item : existing)),
    );
    const nextStats = await api.getStats();
    setStats(nextStats);
    toast.success(`Updated "${item.name}"`);
  }

  async function handleQuickUpdateUrl(id: string, targetUrl: string) {
    await handleUpdate(id, { targetUrl });
  }

  async function handleToggleActive(item: QrCodeWithStats) {
    const nextState = !item.isActive;
    const { item: updated } = await api.updateQrCode(item.id, {
      isActive: nextState,
    });
    setItems((prev) =>
      prev.map((existing) => (existing.id === item.id ? updated : existing)),
    );
    const nextStats = await api.getStats();
    setStats(nextStats);
    toast.success(nextState ? `Resumed "${item.name}"` : `Paused "${item.name}"`);
  }

  async function handleDelete(item: QrCodeWithStats) {
    await api.deleteQrCode(item.id);
    setItems((prev) => prev.filter((existing) => existing.id !== item.id));
    const nextStats = await api.getStats();
    setStats(nextStats);
    toast.success(`Deleted "${item.name}"`);
  }

  async function handleLogout() {
    await api.logout();
    setItems([]);
    setStats(EMPTY_STATS);
    setAuthState("unauthenticated");
    toast("Signed out");
    navigate("/");
  }

  const isAuthenticated = authState === "authenticated";

  function renderPage() {
    if (route === "/") {
      return <HomePage authenticated={isAuthenticated} onNavigate={navigate} />;
    }

    if (route === "/help") {
      return <HelpPage authenticated={isAuthenticated} onNavigate={navigate} />;
    }

    if (route === "/about") {
      return <AboutPage authenticated={isAuthenticated} onNavigate={navigate} />;
    }

    if (route === "/pricing" && IS_CLOUD_EDITION) {
      return (
        <PricingPage authenticated={isAuthenticated} onNavigate={navigate} />
      );
    }

    if (route === "/privacy") {
      return (
        <PrivacyPage authenticated={isAuthenticated} onNavigate={navigate} />
      );
    }

    if (authState === "loading") {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--color-paper)] text-[var(--color-ink-muted)] text-sm">
          Loading DynamicQR...
        </div>
      );
    }

    if (route === "/login" || !isAuthenticated) {
      return (
        <LoginScreen
          configured={authState !== "unconfigured"}
          onNavigate={navigate}
          onSuccess={() => {
            setAuthState("authenticated");
            toast.success("Welcome back");
            navigate("/dashboard");
            void loadDashboard();
          }}
        />
      );
    }

    return (
      <div className="min-h-screen bg-[var(--bg-subtle)]">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-[var(--border-hairline)]">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex items-center gap-2.5 text-left btn-press"
              title="Go to Home Page"
            >
              <div className="w-9 h-9 rounded-lg bg-[var(--bg-lime)] border-[1.5px] border-[var(--bg-forest)] text-[var(--bg-forest)] flex items-center justify-center">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <span className="font-display text-lg font-extrabold tracking-tight text-[var(--ink-primary)] block leading-none">
                  DynamicQR
                </span>
                <span className="text-[11px] text-[var(--ink-muted)] hidden sm:block mt-0.5">
                  Owner Dashboard
                </span>
              </div>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/help")}
                className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 rounded-full border border-[var(--border-hairline)] hover:border-[var(--bg-forest)] text-[var(--ink-secondary)] text-sm font-medium whitespace-nowrap btn-press"
                title="Help & User Guide"
              >
                <HelpCircle className="w-4 h-4" />
                <span className="hidden sm:inline">Help</span>
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full btn-lime text-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>New QR Code</span>
              </button>
              <button
                type="button"
                onClick={handleLogout}
                title="Sign out"
                className="inline-flex items-center gap-1.5 p-2 sm:px-3.5 rounded-full border border-[var(--border-hairline)] hover:border-[var(--bg-forest)] text-[var(--ink-secondary)] text-sm font-medium whitespace-nowrap btn-press"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          <StatsBar stats={stats} />

          {/* Search + Refresh bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-[var(--color-ink-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name, short link, or destination URL..."
                className="w-full pl-9 pr-3.5 py-2 text-sm bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl focus:outline-none focus:ring-2 focus:ring-[var(--color-accent)]/20 focus:border-[var(--color-accent)]"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadDashboard()}
              disabled={loadingData}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-border)] hover:bg-[var(--color-paper-2)] text-[var(--color-ink-secondary)] text-xs font-medium whitespace-nowrap btn-press disabled:opacity-50"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${loadingData ? "animate-spin" : ""}`}
              />
              Refresh counts
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 flex items-center gap-2 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* QR Code List or Empty State */}
          {items.length === 0 && !loadingData ? (
            <div className="bg-[var(--color-surface)] border border-dashed border-[var(--color-border-strong)] rounded-2xl p-10 sm:p-14 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[var(--color-paper-2)] text-[var(--color-ink)] flex items-center justify-center mx-auto mb-4">
                <QrCode className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-semibold text-[var(--color-ink)]">
                Create your first dynamic QR code
              </h2>
              <p className="text-sm text-[var(--color-ink-secondary)] max-w-md mx-auto mt-1.5 leading-relaxed">
                Print it on menus, flyers, yard signs, or business cards.
                Whenever your link changes, update the destination here in
                seconds — no reprinting required.
              </p>
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--color-ink)] hover:bg-stone-800 text-white text-sm font-medium whitespace-nowrap btn-press"
              >
                <Plus className="w-4 h-4" />
                Create QR Code
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="card-tactile rounded-2xl p-8 text-center text-sm text-[var(--color-ink-muted)]">
              No QR codes match &quot;{query}&quot;.
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredItems.map((item) => (
                  <QrCard
                    key={item.id}
                    item={item}
                    onEdit={(qr) => setEditingItem(qr)}
                    onPrint={(qr) => setPrintingItem(qr)}
                    onQuickUpdateUrl={handleQuickUpdateUrl}
                    onToggleActive={handleToggleActive}
                    onDelete={handleDelete}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}
        </main>

        {/* Modals */}
        <AnimatePresence>
          {createOpen && (
            <QrModal
              key="create-modal"
              mode="create"
              onClose={() => setCreateOpen(false)}
              onCreate={handleCreate}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {editingItem && (
            <QrModal
              key={`edit-${editingItem.id}`}
              mode="edit"
              initial={editingItem}
              onClose={() => setEditingItem(null)}
              onUpdate={handleUpdate}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {printingItem && (
            <PrintModal
              key={`print-${printingItem.id}`}
              item={printingItem}
              onClose={() => setPrintingItem(null)}
            />
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      {renderPage()}
      <Toaster position="bottom-right" richColors />
    </MotionConfig>
  );
}
