import type { Metadata } from "next";
import localFont from "next/font/local";
import AppProvider from "@/providers/app/app.provider";
import LayoutProviderComponent from "@/layout/components/LayoutProviderComponent/LayoutProviderComponent";
import "./tailwind.css";
import "./globals.scss";

const montserrat = localFont({
  src: "../../node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2",
  weight: "300 700",
  variable: "--font-montserrat",
  display: "swap",
});

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const TITLE = "SepsisWatch: early sepsis risk from ICU vitals";
const DESC = "Predicts sepsis 6 hours early on 20,336 real ICU patients (PhysioNet 2019). Portfolio project, decision support only, not a medical device.";
const OG = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/og.jpg`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: TITLE,
  description: DESC,
  openGraph: { title: TITLE, description: DESC, type: "website", siteName: "SepsisWatch", images: [{ url: OG, width: 1200, height: 630, alt: "SepsisWatch" }] },
  twitter: { card: "summary_large_image", title: TITLE, description: DESC, images: [OG] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={montserrat.variable}>
      <body>
        <AppProvider>
          <LayoutProviderComponent>{children}</LayoutProviderComponent>
        </AppProvider>
      </body>
    </html>
  );
}
