import { palette } from "@/theme/Theme";

export interface Series { name: string; color: string; values: number[] }

/** Multi-series line chart over epochs; each series scaled on its own axis via `normalize`. */
export default function LineChart({ series, xLabel = "epoch", height = 240 }: { series: Series[]; xLabel?: string; height?: number }) {
  const W = 640, H = height, L = 12, R = 12, T = 12, B = 44;
  const n = Math.max(...series.map((s) => s.values.length)) - 1 || 1;
  return (
    <figure style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Training curves: ${series.map((s) => s.name).join(", ")}`}>
        <line x1={L} x2={W - R} y1={H - B} y2={H - B} stroke={palette.line} />
        {series.map((s) => {
          const lo = Math.min(...s.values), hi = Math.max(...s.values), span = hi - lo || 1;
          const d = s.values.map((v, i) => `${i ? "L" : "M"}${(L + (i / n) * (W - L - R)).toFixed(1)},${(T + (1 - (v - lo) / span) * (H - T - B)).toFixed(1)}`).join(" ");
          return <path key={s.name} d={d} fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" />;
        })}
        <text x={W / 2} y={H - 26} fontSize={11} textAnchor="middle" fill={palette.muted}>{xLabel} (1 to {n + 1})</text>
        {series.map((s, i) => (
          <g key={s.name} transform={`translate(${L + i * 190},${H - 10})`}>
            <rect width={12} height={4} y={-4} fill={s.color} rx={2} />
            <text x={18} fontSize={11} fill={palette.ink}>{s.name} ({Math.min(...s.values).toPrecision(3)} to {Math.max(...s.values).toPrecision(3)})</text>
          </g>
        ))}
      </svg>
    </figure>
  );
}
