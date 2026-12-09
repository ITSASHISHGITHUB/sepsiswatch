"use client";
import { Alert, Box, Card, CircularProgress, Typography } from "@mui/material";
import BarList from "@/components/chart/BarList/BarList";
import LineChart from "@/components/chart/LineChart/LineChart";
import DataTable, { type Column } from "@/components/data-table/DataTable/DataTable";
import PageHeader from "@/components/typography/PageHeader/PageHeader";
import { useDemoData } from "@/hooks/DemoData.hook";
import { modelRows } from "@/models/DemoModel/Demo.model";
import { num, pct } from "@/utils/helpers";

type Row = ReturnType<typeof modelRows>[number];
const COLS: Column<Row>[] = [
  { key: "name", header: "Model", render: (r) => <strong>{r.name}</strong> },
  { key: "auroc", header: "AUROC", align: "right", render: (r) => num(r.auroc) },
  { key: "auprc", header: "AUPRC", align: "right", render: (r) => num(r.auprc) },
  { key: "sens", header: "Sensitivity", align: "right", render: (r) => pct(r.sensitivity, 0) },
  { key: "lead", header: "Median lead (h)", align: "right", render: (r) => r.median_lead_hours ?? "n/a" },
  { key: "fa", header: "False alerts / pt-day", align: "right", render: (r) => num(r.false_alerts_per_patient_day, 3) },
  { key: "thr", header: "Threshold", align: "right", render: (r) => num(r.threshold, 2) },
];

export default function ResultsView() {
  const { data, error, loading } = useDemoData();
  if (loading) return <CircularProgress aria-label="Loading" />;
  if (error || !data) return <Alert severity="error">Could not load results: {error}</Alert>;
  const { results } = data;
  const split = (["train", "val", "test"] as const).map((k) => ({ k, ...results.data[k] }));
  return (
    <Box sx={{ display: "grid", gap: 3 }}>
      <PageHeader title="Results" subtitle="All metrics are computed on the held-out test patients, with thresholds chosen on validation data." />
      <Card sx={{ p: 1 }}><DataTable columns={COLS} rows={modelRows(data)} rowKey={(r) => r.key} caption="Model comparison" /></Card>
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" } }}>
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h3" sx={{ mb: 1 }}>GRU training curve</Typography>
          <LineChart series={[
            { name: "train loss", color: "#b45309", values: results.gru.history.map((h) => h.train_loss) },
            { name: "val AUPRC", color: "#0f766e", values: results.gru.history.map((h) => h.val_auprc) },
          ]} />
          <Typography variant="caption" color="text.secondary">Each series is scaled to its own range.</Typography>
        </Card>
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h3" sx={{ mb: 2 }}>XGBoost top features</Typography>
          <BarList items={results.xgboost.top_features.slice(0, 10)} />
        </Card>
      </Box>
      <Card sx={{ p: 1 }}>
        <Typography variant="h3" sx={{ p: 1.5 }}>Data split</Typography>
        <DataTable rowKey={(r) => r.k} caption="Data split counts" rows={split} columns={[
          { key: "k", header: "Split", render: (r) => r.k },
          { key: "p", header: "Patients", align: "right", render: (r) => r.patients },
          { key: "h", header: "ICU hours", align: "right", render: (r) => r.hours.toLocaleString("en-US") },
          { key: "s", header: "Septic patients", align: "right", render: (r) => r.septic_patients },
        ]} />
      </Card>
    </Box>
  );
}
