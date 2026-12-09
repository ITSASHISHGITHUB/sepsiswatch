import { Box, Card, Typography } from "@mui/material";
import DisclaimerBanner from "@/components/feedback/DisclaimerBanner/DisclaimerBanner";
import PageHeader from "@/components/typography/PageHeader/PageHeader";
import { LIMITATIONS } from "@/data/static/content";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <Card sx={{ p: 2.5 }}><Typography variant="h3" sx={{ mb: 1 }}>{title}</Typography>{children}</Card>
);

export default function AboutView() {
  return (
    <Box sx={{ display: "grid", gap: 3, maxWidth: 860 }}>
      <PageHeader title="About" subtitle="A portfolio project, not a medical device." />
      <DisclaimerBanner text="SepsisWatch is a portfolio project, not a medical device. It must not be used for clinical decisions." />
      <Section title="Data">
        <Typography>
          Real ICU records from the PhysioNet/Computing in Cardiology Challenge 2019 (early sepsis prediction), released under the Creative Commons Attribution 4.0 (CC BY 4.0) license.
          Reyna et al., &quot;Early Prediction of Sepsis from Clinical Data,&quot; Critical Care Medicine, 2020. Patients are split by patient, never by hour, to avoid leakage.
        </Typography>
      </Section>
      <Section title="Method">
        <Typography>
          Hourly vitals and labs are forward-filled and summarised into rolling features. Three predictors are compared: a transparent qSOFA-lite rule, gradient-boosted trees (XGBoost) and a GRU sequence model.
          Alert thresholds are picked on validation data. Metrics: AUROC, AUPRC, sensitivity before onset, median lead time in hours and false alerts per patient-day.
          Alert notes cite the top contributing vitals; an LLM may draft them but a number-check guardrail falls back to a fixed template if any figure is not in the source facts.
        </Typography>
      </Section>
      <Section title="Limitations">
        <Box component="ul" sx={{ pl: 3, m: 0 }}>{LIMITATIONS.map((l) => <li key={l}><Typography>{l}</Typography></li>)}</Box>
      </Section>
    </Box>
  );
}
