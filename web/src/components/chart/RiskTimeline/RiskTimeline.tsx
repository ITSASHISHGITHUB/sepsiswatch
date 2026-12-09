import { palette } from "@/theme/Theme";

interface Props { risk: number[]; threshold: number; onsetHour: number | null; alertHour: number | null; height?: number }

/** Full-stay risk timeline with threshold, first alert and sepsis onset markers. */
export default function RiskTimeline({ risk, threshold, onsetHour, alertHour, height = 280 }: Props) {
  const W = 800, H = height, L = 40, R = 12, T = 14, B = 30;
  const n = Math.max(risk.length - 1, 1);
  const x = (h: number) => L + (h / n) * (W - L - R);
  const y = (v: number) => T + (1 - v) * (H - T - B);
  const d = risk.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const step = Math.max(1, Math.ceil(risk.length / 10));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img"
      aria-label={`Risk timeline over ${risk.length} hours${onsetHour != null ? `, sepsis onset at hour ${onsetHour}` : ", no sepsis onset"}`}>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke={palette.line} />
          <text x={L - 6} y={y(t) + 4} fontSize={11} textAnchor="end" fill={palette.muted}>{t.toFixed(2)}</text>
        </g>
      ))}
      {risk.map((_, i) => i % step === 0 && (
        <text key={i} x={x(i)} y={H - 10} fontSize={11} textAnchor="middle" fill={palette.muted}>{i}</text>
      ))}
      <text x={W / 2} y={H - 0} fontSize={10} textAnchor="middle" fill={palette.muted}>ICU hour</text>
      <line x1={L} x2={W - R} y1={y(threshold)} y2={y(threshold)} stroke={palette.warn} strokeDasharray="6 4" />
      <text x={W - R} y={y(threshold) - 5} fontSize={11} textAnchor="end" fill={palette.warn}>alert threshold {threshold.toFixed(2)}</text>
      {onsetHour != null && (<g>
        <line x1={x(onsetHour)} x2={x(onsetHour)} y1={T} y2={H - B} stroke={palette.danger} strokeWidth={2} />
        <text x={x(onsetHour) + 5} y={T + 11} fontSize={11} fill={palette.danger}>sepsis onset (h{onsetHour})</text>
      </g>)}
      {alertHour != null && (<g>
        <circle cx={x(alertHour)} cy={y(risk[alertHour])} r={5} fill={palette.warn} stroke="#fff" strokeWidth={2} />
        <text x={x(alertHour) - 7} y={y(risk[alertHour]) + 16} fontSize={11} textAnchor="end" fill={palette.warn}>first alert (h{alertHour})</text>
      </g>)}
      <path d={d} fill="none" stroke={palette.primary} strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}
