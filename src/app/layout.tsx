import type { Metadata } from "next";
import "./globals.css";
import "./dashboard.css";

export const metadata: Metadata = {
  title: "OrtakHat | Sanayi & Nakit Karar Ağı",
  description: "KOBİ'lerin yurtiçi ve yurtdışı ihaleleri onaylı üretim ortaklarıyla, nakit limitini aşmadan almasını sağlayan karar platformu.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
