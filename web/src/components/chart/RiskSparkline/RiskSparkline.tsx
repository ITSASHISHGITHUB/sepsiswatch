import { palette } from "@/theme/Theme";

interface Props { values: number[]; threshold: number; width?: number; height?: number; maxLen?: number }

/** Tiny risk trace with dashed threshold line. Y axis is fixed 0..1. */
export default function RiskSparkline({ values, threshold, width = 220, height = 48, maxLen }: Props) {
  const n = Math.max(maxLen ?? values.length, 2);
  const x = (i: number) => (i / (n - 1)) * (width - 4) + 2;
  const y = (v: number) => height - 3 - v * (height - 6);
  const d = values.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const last = values[values.length - 1];
  const hot = last != null && last >= threshold;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img"
      aria-label={`Risk trace, latest ${last != null ? last.toFixed(2) : "none"}, threshold ${threshold.toFixed(2)}`}>
      <line x1={0} x2={width} y1={y(threshold)} y2={y(threshold)} stroke={palette.warn} strokeDasharray="4 3" strokeWidth={1} />
      {d && <path d={d} fill="none" stroke={hot ? palette.danger : palette.primary} strokeWidth={2} strokeLinejoin="round" />}
      {last != null && <circle cx={x(values.length - 1)} cy={y(last)} r={3} fill={hot ? palette.danger : palette.primary} />}
    </svg>
  );
}
