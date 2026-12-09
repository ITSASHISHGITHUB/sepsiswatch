import { Box, Typography } from "@mui/material";
import type { ReactNode } from "react";

export default function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 2, flexWrap: "wrap", mb: 3 }}>
      <Box>
        <Typography variant="h2" component="h1">{title}</Typography>
        {subtitle && <Typography variant="subtitle1" sx={{ mt: 0.5, maxWidth: 720 }}>{subtitle}</Typography>}
      </Box>
      {action}
    </Box>
  );
}
