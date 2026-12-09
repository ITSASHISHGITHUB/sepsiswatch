import { DEMO_URL } from "@/utils/constants";
import type { DemoData } from "./interfaces/demo.interface";

let cache: Promise<DemoData> | null = null;

/** Static mode: read the pre-exported demo.json shipped with the site. */
export function fetchDemo(): Promise<DemoData> {
  if (!cache) {
    cache = fetch(DEMO_URL).then((r) => {
      if (!r.ok) throw new Error(`demo.json: HTTP ${r.status}`);
      return r.json() as Promise<DemoData>;
    });
    cache.catch(() => (cache = null));
  }
  return cache;
}
