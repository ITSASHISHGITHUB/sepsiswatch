"use client";
import { Box, Card, Chip, Typography } from "@mui/material";
import { WarningCircle } from "@phosphor-icons/react";
import RiskSparkline from "@/components/chart/RiskSparkline/RiskSparkline";
import type { PatientSnapshot } from "@/models/PatientModel/Patient.model";
import { VITAL_KEYS, VITAL_META } from "@/utils/constants";

interface Props { p: PatientSnapshot; threshold: number; maxLen: number; selected: boolean; onSelect: () => void }

export default function PatientCard({ p, threshold, maxLen, selected, onSelect }: Props) {
  return (
    <Card
      component="button" type="button" onClick={onSelect} aria-pressed={selected}
      className={p.alerting ? "sw-alert-pulse" : undefined}
      sx={{
        p: 2, textAlign: "left", cursor: "pointer", width: "100%", font: "inherit", color: "inherit", bgcolor: p.alerting ? "#fef2f2" : "background.paper",
        borderColor: selected ? "primary.main" : p.alerting ? "error.main" : "divider", borderWidth: selected ? 2 : 1,
      }}
    >
      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1 }}>
        <Typography variant="h4">{p.id}</Typography>
        {p.alerting
          ? <Chip size="small" color="error" icon={<WarningCircle weight="fill" />} label="ALERT" />
          : <Chip size="small" variant="outlined" label="Stable" />}
      </Box>
      <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
        <Typography variant="h3" className="sw-tabular" color={p.alerting ? "error" : "text.primary"}>{p.current.toFixed(2)}</Typography>
        <Typography variant="caption" color="text.secondary">risk (threshold {threshold.toFixed(2)})</Typography>
      </Box>
      <RiskSparkline values={p.risk} threshold={threshold} maxLen={maxLen} />
      <Box sx={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 0.5, mt: 1 }}>
        {VITAL_KEYS.map((k) => (
          <Box key={k}>
            <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>{VITAL_META[k].label}</Typography>
            <Typography variant="body2" className="sw-tabular" sx={{ fontWeight: 600 }}>{p.vitals[k] ?? "n/a"}</Typography>
          </Box>
        ))}
      </Box>
    </Card>
  );
}
