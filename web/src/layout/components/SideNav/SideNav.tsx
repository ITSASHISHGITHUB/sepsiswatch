"use client";
import { Box, Drawer, Typography, List, ListItemButton, ListItemIcon, ListItemText } from "@mui/material";
import { ChartBar, House, Info, Pulse } from "@phosphor-icons/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useAppDispatch, useAppSelector } from "@/lib/store";
import { closeNav } from "@/lib/store/slices/ui.slice";
import { MODE_LABEL, NAV_ITEMS } from "@/utils/constants";

const ICONS: Record<string, ReactNode> = { house: <House size={20} />, pulse: <Pulse size={20} />, chart: <ChartBar size={20} />, info: <Info size={20} /> };
export const NAV_WIDTH = 220;

function Items() {
  const path = usePathname() || "/";
  const dispatch = useAppDispatch();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  return (
    <List component="nav" aria-label="Main" sx={{ p: 1.5 }}>
      {NAV_ITEMS.map((i) => (
        <ListItemButton key={i.href} component={Link} href={i.href} selected={active(i.href)} onClick={() => dispatch(closeNav())} sx={{ borderRadius: 2, mb: 0.5 }}>
          <ListItemIcon sx={{ minWidth: 34 }}>{ICONS[i.icon]}</ListItemIcon>
          <ListItemText primary={i.label} slotProps={{ primary: { sx: { fontWeight: 600, fontSize: "0.9rem" } } }} />
        </ListItemButton>
      ))}
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", px: 1.5, pt: 2 }}>{MODE_LABEL}</Typography>
    </List>
  );
}

export default function SideNav() {
  const open = useAppSelector((s) => s.ui.navOpen);
  const dispatch = useAppDispatch();
  return (
    <>
      <Drawer variant="temporary" open={open} onClose={() => dispatch(closeNav())} sx={{ display: { md: "none" }, "& .MuiDrawer-paper": { width: NAV_WIDTH } }}>
        <Items />
      </Drawer>
      <Box component="aside" sx={{ display: { xs: "none", md: "block" }, width: NAV_WIDTH, flexShrink: 0, borderRight: "1px solid", borderColor: "divider", bgcolor: "background.paper" }}>
        <Items />
      </Box>
    </>
  );
}
