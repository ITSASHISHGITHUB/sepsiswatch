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

export const metadata: Metadata = {
  title: "SepsisWatch: early sepsis risk from ICU vitals",
  description: "Portfolio project: predicts sepsis up to 6 hours early on PhysioNet 2019 data. Decision support only, not a medical device.",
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
