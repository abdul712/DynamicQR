import { useState, type FormEvent } from "react";
import { AlertCircle, ArrowLeft, HelpCircle, Lock, QrCode, Terminal } from "lucide-react";
import { api, ApiClientError } from "../lib/api.ts";
import type { AppRoute } from "./PublicNav.tsx";

interface LoginScreenProps {
  configured: boolean;
  onSuccess: () => void;
  onNavigate: (route: AppRoute) => void;
}

export function LoginScreen({
  configured,
  onSuccess,
  onNavigate,
}: LoginScreenProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await api.login(password);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Could not sign in. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-stone-50">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-between text-xs">
          <button
            type="button"
            onClick={() => onNavigate("/")}
            className="inline-flex items-center gap-1.5 text-stone-500 hover:text-stone-900 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Home
          </button>
          <button
            type="button"
            onClick={() => onNavigate("/help")}
            className="inline-flex items-center gap-1 text-stone-500 hover:text-stone-900 transition"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            Help &amp; Guide
          </button>
        </div>

        <div className="flex items-center justify-center gap-2.5 mb-8">
          <div className="w-10 h-10 rounded-xl bg-stone-900 text-white flex items-center justify-center shadow-sm">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-stone-900 leading-none">
              DynamicQR
            </h1>
            <p className="text-xs text-stone-500 mt-1">
              Print once · Edit destination forever
            </p>
          </div>
        </div>

        {!configured ? (
          <div className="bg-white border border-amber-200 rounded-2xl p-6 shadow-xs">
            <div className="flex items-start gap-3">
              <div className="p-2 rounded-lg bg-amber-50 text-amber-700 shrink-0">
                <Terminal className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-stone-900">
                  Finish 1-step setup
                </h2>
                <p className="text-sm text-stone-600 mt-1 leading-relaxed">
                  Set your{" "}
                  <code className="px-1.5 py-0.5 bg-stone-100 rounded text-xs font-mono">
                    ADMIN_PASSWORD
                  </code>{" "}
                  secret so only you can edit QR destinations.
                </p>
                <div className="mt-4 bg-stone-900 text-stone-100 rounded-xl p-3 font-mono text-xs overflow-x-auto">
                  npx wrangler secret put ADMIN_PASSWORD
                </div>
                <p className="text-xs text-stone-500 mt-3">
                  For local dev, copy{" "}
                  <code className="font-mono">.dev.vars.example</code> to{" "}
                  <code className="font-mono">.dev.vars</code> and restart.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="bg-white border border-stone-200 rounded-2xl p-6 sm:p-8 shadow-xs"
          >
            <div className="mb-6">
              <h2 className="text-lg font-semibold text-stone-900">
                Owner sign in
              </h2>
              <p className="text-sm text-stone-500 mt-1">
                Enter your admin password to manage dynamic QR codes and view scan counts.
              </p>
            </div>

            <label
              htmlFor="admin-password"
              className="block text-sm font-medium text-stone-700 mb-1.5"
            >
              Admin password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="admin-password"
                type="password"
                autoFocus
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full pl-10 pr-3.5 py-2.5 text-sm bg-white border border-stone-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-700 transition"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="mt-3 flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || !password}
              className="mt-5 w-full py-2.5 px-4 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-50 text-white text-sm font-medium transition"
            >
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>
        )}

        <p className="text-center text-xs text-stone-400 mt-6">
          Self-hosted on Cloudflare Workers · Zero expiration ransom
        </p>
      </div>
    </div>
  );
}
