import { Card, Typography } from "@mui/material";
import type { ReactNode } from "react";

interface Props { label: string; value: ReactNode; hint?: string; accent?: string }

export default function StatCard({ label, value, hint, accent }: Props) {
  return (
    <Card sx={{ p: 2.5, height: "100%", borderTop: `3px solid ${accent ?? "var(--mui-palette-primary-main)"}` }}>
      <Typography variant="caption" color="text.secondary" sx={{ textTransform: "uppercase", letterSpacing: ".05em" }}>{label}</Typography>
      <Typography variant="h2" className="sw-tabular" sx={{ mt: 0.5 }}>{value}</Typography>
      {hint && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{hint}</Typography>}
    </Card>
  );
}
