"use client";
import { Box, Card, Chip, IconButton, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import { ArrowCounterClockwise, Pause, Play } from "@phosphor-icons/react";
import { SPEEDS } from "@/utils/constants";

interface Props { hour: number; maxHour: number; playing: boolean; speed: number; done: boolean; alerts: number; onToggle: () => void; onRestart: () => void; onSpeed: (s: number) => void }

export default function Controls({ hour, maxHour, playing, speed, done, alerts, onToggle, onRestart, onSpeed }: Props) {
  return (
    <Card sx={{ p: 1.5, display: "flex", alignItems: "center", gap: 2, flexWrap: "wrap" }}>
      <IconButton color="primary" onClick={onToggle} aria-label={playing && !done ? "Pause replay" : "Play replay"} sx={{ border: "1px solid", borderColor: "divider" }}>
        {playing && !done ? <Pause weight="fill" /> : <Play weight="fill" />}
      </IconButton>
      <IconButton onClick={onRestart} aria-label="Restart replay"><ArrowCounterClockwise /></IconButton>
      <ToggleButtonGroup size="small" exclusive value={speed} onChange={(_, v) => v && onSpeed(v)} aria-label="Replay speed">
        {SPEEDS.map((s) => <ToggleButton key={s} value={s} sx={{ px: 1.5 }}>{s}x</ToggleButton>)}
      </ToggleButtonGroup>
      <Typography variant="body2" className="sw-tabular" sx={{ ml: "auto" }}>ICU hour {hour} / {maxHour}</Typography>
      <Box role="status" aria-live="polite"><Chip size="small" color={alerts ? "error" : "default"} label={`${alerts} active alert${alerts === 1 ? "" : "s"}`} /></Box>
    </Card>
  );
}
