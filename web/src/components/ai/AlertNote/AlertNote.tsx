import { Box, Card, Chip, Typography } from "@mui/material";
import { Sparkle } from "@phosphor-icons/react/dist/ssr";
import DisclaimerBanner from "@/components/feedback/DisclaimerBanner/DisclaimerBanner";
import type { AlertNoteData } from "@/services/demo/interfaces/demo.interface";

export default function AlertNote({ note, patientId, loading }: { note: AlertNoteData | null; patientId?: string; loading?: boolean }) {
  return (
    <Card sx={{ p: 2.5, display: "grid", gap: 1.5 }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Sparkle size={20} color="#0f766e" weight="fill" />
        <Typography variant="h4">Alert note{patientId ? `: ${patientId}` : ""}</Typography>
        {note && <Chip size="small" variant="outlined" label={note.source === "template" ? "template" : "LLM, number-checked"} sx={{ ml: "auto" }} />}
      </Box>
      {loading && <Typography variant="body2" color="text.secondary">Generating note...</Typography>}
      {!loading && !note && (
        <Typography variant="body2" color="text.secondary">
          No alert note yet. Select a patient; notes appear once the risk score crosses the alert threshold.
        </Typography>
      )}
      {note && (
        <>
          <Typography variant="body1">{note.note}</Typography>
          <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gap: 0.75 }}>
            {note.drivers.map((d) => (
              <li key={d.var}>
                <Box sx={{ display: "flex", justifyContent: "space-between", gap: 2 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>{d.label}</Typography>
                  <Typography variant="body2" className="sw-tabular" color="text.secondary">
                    {d.latest ?? "n/a"} {d.unit} (6 h ago: {d.six_hours_ago ?? "n/a"})
                  </Typography>
                </Box>
                <Box sx={{ height: 5, bgcolor: "divider", borderRadius: 3 }}>
                  <Box sx={{ height: "100%", width: `${Math.min(100, Math.abs(d.impact) * 800)}%`, bgcolor: "warning.main", borderRadius: 3 }} />
                </Box>
              </li>
            ))}
          </Box>
        </>
      )}
      <DisclaimerBanner />
    </Card>
  );
}
