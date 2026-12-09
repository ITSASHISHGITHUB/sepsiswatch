"use client";
import { useEffect, useState } from "react";
import { fetchDemo } from "@/services/demo/demo.service";
import type { DemoData } from "@/services/demo/interfaces/demo.interface";

export function useDemoData() {
  const [data, setData] = useState<DemoData | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    fetchDemo().then((d) => alive && setData(d)).catch((e) => alive && setError(String(e.message || e)));
    return () => { alive = false; };
  }, []);
  return { data, error, loading: !data && !error };
}
