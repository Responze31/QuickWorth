import type { Metadata } from "next";
import { Archivo } from "next/font/google";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "SwiftWorth: best-value products for your budget",
  description:
    "Type a product and a budget. Get five options ranked by price, rating and cost per unit.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${archivo.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
