"use client";
import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import { useEffect, useMemo, useState } from "react";
import AlertNote from "@/components/ai/AlertNote/AlertNote";
import PageHeader from "@/components/typography/PageHeader/PageHeader";
import PatientCard from "@/components/patient/PatientCard/PatientCard";
import { useReplay } from "@/hooks/Replay.hook";
import ServerWaking from "@/components/feedback/ServerWaking/ServerWaking";
import { explainAlert, warmUp } from "@/services/api/api.service";
import type { AlertNoteData } from "@/services/demo/interfaces/demo.interface";
import { IS_LIVE } from "@/utils/constants";
import Controls from "./components/Controls";

export default function MonitorView() {
  const r = useReplay();
  const [liveNote, setLiveNote] = useState<{ id: string; note: AlertNoteData } | null>(null);
  const [noteLoading, setNoteLoading] = useState(false);
  const selected = r.patients.find((p) => p.id === r.selectedId) ?? r.patients[0] ?? null;
  const alerts = r.patients.filter((p) => p.alerting).length;
  const maxLen = useMemo(() => (r.data ? r.maxHour + 1 : 48), [r.data, r.maxHour]);

  useEffect(() => { if (IS_LIVE) warmUp(); }, []);

  const selId = selected?.id, selAlert = selected?.alertHour, selAlerting = selected?.alerting;
  useEffect(() => {
    if (!IS_LIVE || !selId || !selAlerting || selAlert == null) return;
    setNoteLoading(true);
    explainAlert(selId, selAlert).then((n) => setLiveNote({ id: selId, note: n })).catch(() => setLiveNote(null)).finally(() => setNoteLoading(false));
  }, [selId, selAlerting, selAlert]);

  const note = IS_LIVE ? (liveNote && liveNote.id === selId ? liveNote.note : null) : selected?.note ?? null;

  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <PageHeader title="Live ward monitor" subtitle="Replay of held-out ICU stays, one ICU hour at a time. Patients are sorted by current risk." />
      {IS_LIVE && <ServerWaking />}
      {r.loading && <CircularProgress aria-label="Loading" />}
      {r.error && <Alert severity="error">Could not load data: {r.error}</Alert>}
      {r.data && (
        <>
          <Controls hour={r.hour} maxHour={r.maxHour} playing={r.playing} speed={r.speed} done={r.done} alerts={alerts}
            onToggle={r.toggle} onRestart={r.restart} onSpeed={r.setSpeed} />
          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", lg: "minmax(0,1fr) 380px" }, alignItems: "start" }}>
            <Box role="list" aria-label="Patients by risk" sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", xl: "repeat(3, 1fr)" } }}>
              {r.patients.map((p) => (
                <Box role="listitem" key={p.id}>
                  <PatientCard p={p} threshold={r.threshold} maxLen={maxLen} selected={selected?.id === p.id} onSelect={() => r.select(p.id)} />
                </Box>
              ))}
            </Box>
            <Box sx={{ position: { lg: "sticky" }, top: 80, display: "grid", gap: 1 }}>
              <AlertNote note={note} patientId={selected?.id} loading={noteLoading} />
              {selected && <Typography variant="caption" color="text.secondary">Full timeline: /patients/{selected.id}</Typography>}
            </Box>
          </Box>
        </>
      )}
    </Box>
  );
}
