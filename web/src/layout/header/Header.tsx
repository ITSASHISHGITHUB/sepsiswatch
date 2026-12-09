"use client";
import { AppBar, Box, Chip, IconButton, Toolbar, Typography } from "@mui/material";
import { Heartbeat, List } from "@phosphor-icons/react";
import Link from "next/link";
import { useAppDispatch } from "@/lib/store";
import { toggleNav } from "@/lib/store/slices/ui.slice";
import { IS_LIVE } from "@/utils/constants";

export default function Header() {
  const dispatch = useAppDispatch();
  return (
    <AppBar position="sticky" color="inherit" elevation={0} sx={{ borderBottom: "1px solid", borderColor: "divider" }}>
      <Toolbar sx={{ gap: 1.5 }}>
        <IconButton aria-label="Open navigation" onClick={() => dispatch(toggleNav())} sx={{ display: { md: "none" } }}><List /></IconButton>
        <Link href="/" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Heartbeat size={26} weight="bold" color="#0f766e" />
          <Typography variant="h4" component="span">SepsisWatch</Typography>
        </Link>
        <Box sx={{ flex: 1 }} />
        <Chip size="small" label={IS_LIVE ? "Live API" : "Static demo"} color={IS_LIVE ? "success" : "default"} variant="outlined" />
        <Chip size="small" label="Not a medical device" color="warning" variant="outlined" sx={{ display: { xs: "none", sm: "inline-flex" } }} />
      </Toolbar>
    </AppBar>
  );
}
