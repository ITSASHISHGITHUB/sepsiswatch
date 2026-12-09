"use client";
import { Box } from "@mui/material";
import type { ReactNode } from "react";
import Footer from "@/layout/footer/Footer";
import Header from "@/layout/header/Header";
import SideNav from "@/layout/components/SideNav/SideNav";

export default function LayoutProviderComponent({ children }: { children: ReactNode }) {
  return (
    <Box sx={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header />
      <Box sx={{ display: "flex", flex: 1 }}>
        <SideNav />
        <Box sx={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column" }}>
          <Box component="main" sx={{ flex: 1, p: { xs: 2, md: 4 }, maxWidth: 1280, width: "100%", mx: "auto" }}>{children}</Box>
          <Footer />
        </Box>
      </Box>
    </Box>
  );
}
