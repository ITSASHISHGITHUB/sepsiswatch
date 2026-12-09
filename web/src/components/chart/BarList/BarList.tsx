import { Box, Typography } from "@mui/material";
import { prettyFeature } from "@/utils/helpers";

export default function BarList({ items, format = (v: number) => v.toFixed(3) }: { items: [string, number][]; format?: (v: number) => string }) {
  const max = Math.max(...items.map((i) => i[1]), 1e-9);
  return (
    <Box component="ul" sx={{ listStyle: "none", p: 0, m: 0, display: "grid", gap: 1.25 }}>
      {items.map(([name, v]) => (
        <li key={name}>
          <Box sx={{ display: "flex", justifyContent: "space-between" }}>
            <Typography variant="body2">{prettyFeature(name)}</Typography>
            <Typography variant="body2" color="text.secondary" className="sw-tabular">{format(v)}</Typography>
          </Box>
          <Box sx={{ height: 8, bgcolor: "divider", borderRadius: 4, overflow: "hidden" }}>
            <Box sx={{ height: "100%", width: `${(v / max) * 100}%`, bgcolor: "primary.main", borderRadius: 4 }} />
          </Box>
        </li>
      ))}
    </Box>
  );
}
