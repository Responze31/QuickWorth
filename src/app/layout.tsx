import type { Metadata } from "next";
import { IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plex = IBM_Plex_Sans({
  variable: "--font-plex",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "QuickWorth: best-value products for your budget",
  description:
    "Type a product and a budget. Get five options ranked by price, rating and cost per unit.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${plex.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
