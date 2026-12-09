export const IS_STATIC = process.env.NEXT_PUBLIC_STATIC === "1";
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";
export const API_URL = process.env.NEXT_PUBLIC_API_URL || "";
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || "";
export const IS_LIVE = !IS_STATIC && !!API_URL;
export const DEMO_URL = `${BASE_PATH}/data/demo.json`;
export const VITAL_KEYS = ["HR", "MAP", "Resp", "Temp", "O2Sat", "Lactate"] as const;
export const VITAL_META: Record<string, { label: string; unit: string }> = {
  HR: { label: "Heart rate", unit: "/min" },
  MAP: { label: "MAP", unit: "mmHg" },
  Resp: { label: "Resp. rate", unit: "/min" },
  Temp: { label: "Temp", unit: "°C" },
  O2Sat: { label: "SpO2", unit: "%" },
  Lactate: { label: "Lactate", unit: "mmol/L" },
};
export const SPEEDS = [1, 2, 4, 8];
export const DISCLAIMER = "Decision support only. Not a diagnosis; not a medical device. Clinical assessment required.";
export const NAV_ITEMS = [
  { href: "/", label: "Overview", icon: "house" },
  { href: "/monitor", label: "Live monitor", icon: "pulse" },
  { href: "/results", label: "Results", icon: "chart" },
  { href: "/about", label: "About", icon: "info" },
] as const;
export const MODE_LABEL = IS_LIVE ? "Live: Next.js on Vercel → NestJS gateway → FastAPI on Render" : "Static demo: precomputed on real models, no server";
