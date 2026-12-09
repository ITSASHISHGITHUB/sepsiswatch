"use client";
import { createTheme } from "@mui/material/styles";
import { typography } from "./Typography";

export const palette = {
  primary: "#0f766e", primaryDark: "#115e59", ink: "#0f172a", muted: "#64748b", line: "#e2e8f0",
  bg: "#f3f7f8", card: "#ffffff", ok: "#15803d", warn: "#b45309", danger: "#b91c1c", dangerBg: "#fef2f2", info: "#0369a1",
};

export const theme = createTheme({
  cssVariables: true,
  palette: {
    primary: { main: palette.primary, dark: palette.primaryDark },
    secondary: { main: "#334155" },
    error: { main: palette.danger },
    warning: { main: palette.warn },
    success: { main: palette.ok },
    background: { default: palette.bg, paper: palette.card },
    text: { primary: palette.ink, secondary: palette.muted },
    divider: palette.line,
  },
  shape: { borderRadius: 12 },
  typography,
  components: {
    MuiCard: { styleOverrides: { root: { border: `1px solid ${palette.line}`, boxShadow: "0 1px 2px rgba(15,23,42,.04)" } } },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTableCell: { styleOverrides: { head: { fontWeight: 600, color: palette.muted, fontSize: "0.75rem", textTransform: "uppercase", letterSpacing: ".04em" } } },
  },
});
