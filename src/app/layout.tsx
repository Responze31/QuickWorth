import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QuickWorth, best-value products for your budget",
  description:
    "Type a product and a budget. See five options ranked by price, rating and cost per unit.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${schibsted.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
