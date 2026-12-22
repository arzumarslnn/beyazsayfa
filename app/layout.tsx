import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CopyGuard from "@/components/CopyGuard";
import WhatsAppFab from "@/components/WhatsAppFab";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: `${SITE.name} · Öğrenci Koçluğu ve Davranış Eğitimi`, template: `%s · ${SITE.name}` },
  description: "Öğrenci koçluğu ve ebeveyn davranış eğitimi. Öğrencilere koçluk yapıyor, ebeveynlere çocuklarının davranışlarını kendi başlarına değiştirmeyi öğretiyoruz.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="tr">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800&family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Header />
        <main>{children}</main>
        <Footer />
        <WhatsAppFab />
        <CopyGuard />
      </body>
    </html>
  );
}
