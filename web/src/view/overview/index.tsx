"use client";
import { Alert, Box, Button, Card, CircularProgress, Typography } from "@mui/material";
import Link from "next/link";
import StatCard from "@/components/card/StatCard/StatCard";
import DisclaimerBanner from "@/components/feedback/DisclaimerBanner/DisclaimerBanner";
import PageHeader from "@/components/typography/PageHeader/PageHeader";
import { useDemoData } from "@/hooks/DemoData.hook";
import { modelRows } from "@/models/DemoModel/Demo.model";
import { HOW_IT_WORKS } from "@/data/static/content";
import { num, pct } from "@/utils/helpers";

export default function OverviewView() {
  const { data, error, loading } = useDemoData();
  const best = data ? [...modelRows(data)].sort((a, b) => b.auprc - a.auprc)[0] : null;
  return (
    <Box sx={{ display: "grid", gap: 4 }}>
      <PageHeader
        title="Spot sepsis hours before it shows"
        subtitle="SepsisWatch reads hourly ICU vitals and raises a risk alert up to 6 hours before sepsis onset, trained and evaluated on real PhysioNet 2019 Challenge data."
        action={<Button component={Link} href="/monitor" variant="contained" size="large">Open live monitor</Button>}
      />
      <DisclaimerBanner />
      {loading && <CircularProgress aria-label="Loading metrics" />}
      {error && <Alert severity="error">Could not load demo data: {error}</Alert>}
      {data && best && (
        <Box component="section" aria-labelledby="metrics">
          <Typography id="metrics" variant="h3" sx={{ mb: 2 }}>Held-out test results ({best.name})</Typography>
          <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr 1fr", md: "repeat(4, 1fr)" } }}>
            <StatCard label="AUROC" value={num(best.auroc)} hint="ranking quality" />
            <StatCard label="Sensitivity" value={pct(best.sensitivity, 0)} hint={`septic patients alerted (${best.septic_patients} in test)`} />
            <StatCard label="Median lead" value={best.median_lead_hours != null ? `${best.median_lead_hours} h` : "n/a"} hint="alert before onset" />
            <StatCard label="False alerts" value={num(best.false_alerts_per_patient_day, 2)} hint="per patient-day" accent="#b45309" />
          </Box>
        </Box>
      )}
      <Box component="section" aria-labelledby="how">
        <Typography id="how" variant="h3" sx={{ mb: 2 }}>How it works</Typography>
        <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "repeat(4, 1fr)" } }}>
          {HOW_IT_WORKS.map((s) => (
            <Card key={s.title} sx={{ p: 2.5 }}>
              <Typography variant="h4" sx={{ mb: 1 }}>{s.title}</Typography>
              <Typography variant="body2" color="text.secondary">{s.text}</Typography>
            </Card>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
