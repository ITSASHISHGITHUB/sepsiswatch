import type { ThemeOptions } from "@mui/material/styles";

const font = "var(--font-montserrat), system-ui, sans-serif";
export const typography: ThemeOptions["typography"] = {
  fontFamily: font,
  h1: { fontWeight: 700, fontSize: "2.4rem", lineHeight: 1.15, letterSpacing: "-0.02em" },
  h2: { fontWeight: 700, fontSize: "1.75rem", lineHeight: 1.2, letterSpacing: "-0.01em" },
  h3: { fontWeight: 600, fontSize: "1.3rem", lineHeight: 1.3 },
  h4: { fontWeight: 600, fontSize: "1.1rem" },
  subtitle1: { fontWeight: 500, fontSize: "1rem", color: "#475569" },
  body1: { fontWeight: 400, fontSize: "0.95rem", lineHeight: 1.65 },
  body2: { fontWeight: 400, fontSize: "0.85rem", lineHeight: 1.55 },
  button: { fontWeight: 600, textTransform: "none" },
  caption: { fontWeight: 500, fontSize: "0.75rem" },
};
