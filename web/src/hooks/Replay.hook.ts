"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { reset, select, setHour, setPlaying, setSpeed } from "@/lib/store/slices/replay.slice";
import { snapshotAt, sortByRisk, type PatientSnapshot } from "@/models/PatientModel/Patient.model";
import { maxHours } from "@/models/DemoModel/Demo.model";
import { openReplaySocket } from "@/services/api/api.service";
import type { ReplayFrame } from "@/services/api/interfaces/api.interface";
import type { DemoData, VitalsRow } from "@/services/demo/interfaces/demo.interface";
import { IS_LIVE } from "@/utils/constants";
import { useDemoData } from "./DemoData.hook";

const BASE_MS_PER_HOUR = 1200;

interface LiveSeries { risk: number[]; vitals: Partial<VitalsRow> }

/** Ward replay clock. Static mode steps through demo.json; live mode consumes the WebSocket stream. */
export function useReplay() {
  const dispatch = useAppDispatch();
  const { hour, playing, speed, selectedId } = useAppSelector((s) => s.replay);
  const { data, error, loading } = useDemoData();
  const [live, setLive] = useState<Record<string, LiveSeries>>({});
  const [liveThreshold, setLiveThreshold] = useState<number | null>(null);
  const [liveDone, setLiveDone] = useState(false);
  const playingRef = useRef(playing);
  playingRef.current = playing;

  const maxHour = data ? maxHours(data) - 1 : 0;

  // Static clock
  useEffect(() => {
    if (IS_LIVE || !data || !playing) return;
    const id = setInterval(() => {
      dispatch(setHour(Math.min(hour + 1, maxHour)));
      if (hour + 1 >= maxHour) dispatch(setPlaying(false));
    }, BASE_MS_PER_HOUR / speed);
    return () => clearInterval(id);
  }, [data, playing, speed, hour, maxHour, dispatch]);

  // Live stream (frames received while paused are dropped)
  useEffect(() => {
    if (!IS_LIVE) return;
    setLive({}); setLiveDone(false); dispatch(setHour(0));
    return openReplaySocket(BASE_MS_PER_HOUR / 1000 / speed, (f: ReplayFrame) => {
      if (f.done) return setLiveDone(true);
      if (!playingRef.current || !f.patients) return;
      if (f.threshold != null) setLiveThreshold(f.threshold);
      if (f.hour != null) dispatch(setHour(f.hour));
      setLive((prev) => {
        const next = { ...prev };
        for (const p of f.patients!) {
          const cur = next[p.patient_id] ?? { risk: [], vitals: {} };
          next[p.patient_id] = { risk: [...cur.risk, p.risk], vitals: p.vitals };
        }
        return next;
      });
    }, () => undefined);
  }, [speed, dispatch]);

  const threshold = IS_LIVE ? liveThreshold ?? data?.threshold ?? 0.5 : data?.threshold ?? 0.5;

  const patients: PatientSnapshot[] = useMemo(() => {
    if (IS_LIVE) {
      return Object.entries(live).map(([id, s]) => {
        const cur = s.risk[s.risk.length - 1] ?? 0;
        const first = s.risk.findIndex((r) => r >= threshold);
        return { id, risk: s.risk, current: cur, vitals: s.vitals, alerting: cur >= threshold,
          alertHour: first >= 0 ? first : null, note: null, onsetHour: null };
      }).sort(sortByRisk);
    }
    return (data?.patients ?? []).map((p) => snapshotAt(p, hour, threshold)).sort(sortByRisk);
  }, [data, hour, live, threshold]);

  return {
    data: data as DemoData | null, error, loading, patients, hour, maxHour, playing, speed, selectedId, threshold,
    done: IS_LIVE ? liveDone : hour >= maxHour,
    toggle: useCallback(() => {
      if (!IS_LIVE && hour >= maxHour) dispatch(reset()); else dispatch(setPlaying(!playing));
    }, [dispatch, playing, hour, maxHour]),
    restart: useCallback(() => dispatch(reset()), [dispatch]),
    setSpeed: useCallback((s: number) => dispatch(setSpeed(s)), [dispatch]),
    select: useCallback((id: string | null) => dispatch(select(id)), [dispatch]),
  };
}
