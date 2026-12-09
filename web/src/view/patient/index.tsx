"use client";
import { Alert, Box, Button, Card, CircularProgress, Typography } from "@mui/material";
import Link from "next/link";
import AlertNote from "@/components/ai/AlertNote/AlertNote";
import StatCard from "@/components/card/StatCard/StatCard";
import RiskTimeline from "@/components/chart/RiskTimeline/RiskTimeline";
import DataTable, { type Column } from "@/components/data-table/DataTable/DataTable";
import PageHeader from "@/components/typography/PageHeader/PageHeader";
import { useDemoData } from "@/hooks/DemoData.hook";
import { leadHours } from "@/models/PatientModel/Patient.model";
import { VITAL_KEYS, VITAL_META } from "@/utils/constants";

type Row = { hour: number; risk: number } & Record<string, number | null>;

export default function PatientView({ id }: { id: string }) {
  const { data, error, loading } = useDemoData();
  const p = data?.patients.find((x) => x.patient_id === id);
  if (loading) return <CircularProgress aria-label="Loading" />;
  if (error || !data || !p) return <Alert severity="warning">Patient not found. <Link href="/monitor">Back to monitor</Link></Alert>;
  const first = p.risk.findIndex((r) => r >= data.threshold);
  const lead = leadHours(p);
  const rows: Row[] = p.risk.map((r, h) => ({ hour: h, risk: r, ...p.vitals[h] }));
  const cols: Column<Row>[] = [
    { key: "hour", header: "Hour", render: (r) => r.hour },
    { key: "risk", header: "Risk", align: "right", render: (r) => r.risk.toFixed(2) },
    ...VITAL_KEYS.map((k) => ({ key: k, header: `${VITAL_META[k].label} (${VITAL_META[k].unit})`, align: "right" as const, render: (r: Row) => r[k] ?? "n/a" })),
  ];
  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <PageHeader title={`Patient ${p.patient_id}`} subtitle={p.onset_hour != null ? `Sepsis onset at ICU hour ${p.onset_hour}.` : "No sepsis onset during this stay."}
        action={<Button component={Link} href="/monitor" variant="outlined">Back to monitor</Button>} />
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "repeat(3, 1fr)" } }}>
        <StatCard label="Stay length" value={`${p.risk.length} h`} />
        <StatCard label="First alert" value={first >= 0 ? `h${first}` : "none"} accent="#b45309" />
        <StatCard label="Lead time" value={lead != null ? `${lead} h` : "n/a"} hint="alert to onset" />
      </Box>
      <Card sx={{ p: 2.5 }}>
        <Typography variant="h3" sx={{ mb: 1 }}>Risk timeline vs. onset</Typography>
        <RiskTimeline risk={p.risk} threshold={data.threshold} onsetHour={p.onset_hour} alertHour={first >= 0 ? first : null} />
      </Card>
      <AlertNote note={p.note} patientId={p.patient_id} />
      <Card sx={{ p: 1 }}><DataTable columns={cols} rows={rows} rowKey={(r) => String(r.hour)} caption="Hourly risk and vitals" /></Card>
    </Box>
  );
}
