import { Box, Typography } from "@mui/material";

export default function Footer() {
  return (
    <Box component="footer" sx={{ borderTop: "1px solid", borderColor: "divider", py: 3, px: 3, mt: 6 }}>
      <Typography variant="body2" color="text.secondary">
        SepsisWatch is a portfolio project and not a medical device. Data: PhysioNet/Computing in Cardiology Challenge 2019, CC BY 4.0.
      </Typography>
    </Box>
  );
}
