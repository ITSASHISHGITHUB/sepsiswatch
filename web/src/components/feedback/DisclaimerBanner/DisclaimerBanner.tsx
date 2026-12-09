import { Alert } from "@mui/material";
import { DISCLAIMER } from "@/utils/constants";

export default function DisclaimerBanner({ text = DISCLAIMER }: { text?: string }) {
  return <Alert severity="info" variant="outlined" sx={{ bgcolor: "#f0f9ff", fontSize: "0.82rem" }}>{text}</Alert>;
}
