import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClaimShot — Turn a delayed flight or crushed parcel into a legal demand",
  description:
    "Drop a delayed-flight screenshot, smashed holiday package photo, or surprise junk fee. Get a verified statutory payout calculation (EU261, UK261, US DOT, FTC/FCBA) and a ready-to-send PDF demand packet. No login.",
  openGraph: {
    title: "ClaimShot — Don't leave your refund with the airline",
    description:
      "Text or upload a delay screenshot, crushed parcel, or surprise fee. Get your verified payout and a PDF demand packet in seconds.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
