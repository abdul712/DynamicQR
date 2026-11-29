import type { DailyScanPoint } from "../../shared/types.ts";

interface SparklineProps {
  points: DailyScanPoint[];
}

export function Sparkline({ points }: SparklineProps) {
  if (points.length === 0) return null;

  const width = 112;
  const height = 28;
  const maxVal = Math.max(...points.map((p) => p.count), 1);
  const barWidth = Math.max(4, Math.floor((width - (points.length - 1) * 2) / points.length));
  const gap = 2;

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
      role="img"
      aria-label="14-day scan activity"
    >
      {points.map((pt, idx) => {
        const barHeight = pt.count > 0 ? Math.max(4, Math.round((pt.count / maxVal) * (height - 4))) : 2;
        const x = idx * (barWidth + gap);
        const y = height - barHeight;
        return (
          <rect
            key={pt.date}
            x={x}
            y={y}
            width={barWidth}
            height={barHeight}
            rx={1.5}
            className={pt.count > 0 ? "fill-emerald-600" : "fill-stone-200"}
          >
            <title>{`${pt.date}: ${pt.count} scan${pt.count === 1 ? "" : "s"}`}</title>
          </rect>
        );
      })}
    </svg>
  );
}
