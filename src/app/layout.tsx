import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QuickWorth, find it for less",
  description:
    "Search any product. Find the same one at a lower price, or a cheaper alternative with similar specs.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`${figtree.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
