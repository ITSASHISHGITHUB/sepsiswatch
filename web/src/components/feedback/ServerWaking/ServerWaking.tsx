"use client";
import { Alert, LinearProgress } from "@mui/material";
import { useEffect, useState } from "react";
import { onWake } from "@/services/api/api.service";

/** Shown while a free-tier backend is cold-starting and requests are being retried. */
export default function ServerWaking() {
  const [s, setS] = useState({ attempt: 0, max: 0 });
  useEffect(() => onWake((attempt, max) => setS({ attempt, max })), []);
  if (!s.attempt) return null;
  return (
    <Alert severity="info" role="status" sx={{ display: "block" }}>
      Free-tier server waking up, retrying (attempt {s.attempt} of {s.max}). This can take up to a minute after idle time.
      <LinearProgress sx={{ mt: 1 }} />
    </Alert>
  );
}
