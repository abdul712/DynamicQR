import type { DashboardStats } from "../../shared/types.ts";

interface StatsBarProps {
  stats: DashboardStats;
}

export function StatsBar({ stats }: StatsBarProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      <div className="block-3d-subtle rounded-2xl p-4">
        <div className="text-xs font-semibold text-[var(--ink-muted)]">
          Active QR codes
        </div>
        <div className="mt-2 flex items-baseline gap-1.5">
          <span className="font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
            {stats.activeCodes}
          </span>
          <span className="text-xs text-[var(--ink-muted)]">
            / {stats.totalCodes} total
          </span>
        </div>
      </div>

      <div className="block-3d-subtle rounded-2xl p-4">
        <div className="text-xs font-semibold text-[var(--ink-muted)]">
          Total scans
        </div>
        <div className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[var(--ink-primary)]">
          {stats.totalScans.toLocaleString()}
        </div>
      </div>

      <div className="block-3d-subtle rounded-2xl p-4">
        <div className="text-xs font-semibold text-[var(--ink-muted)]">
          Last 7 days
        </div>
        <div className="mt-2 font-display text-2xl font-extrabold tracking-tight text-[var(--bg-forest)]">
          {stats.scansLast7Days.toLocaleString()}
        </div>
      </div>

      <div className="bg-[var(--bg-lime)] border-2 border-[var(--bg-forest)] shadow-[4px_4px_0px_var(--bg-forest)] rounded-2xl p-4">
        <div className="text-xs font-bold text-[var(--bg-forest)]">
          Link permanence
        </div>
        <div className="mt-2 font-display text-base font-extrabold text-[var(--bg-forest)]">
          Never expires
        </div>
        <p className="text-xs text-[var(--bg-forest)]/80 mt-0.5">
          Your domain · Zero ransom
        </p>
      </div>
    </div>
  );
}
