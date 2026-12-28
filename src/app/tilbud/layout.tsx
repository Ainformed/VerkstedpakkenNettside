import type { Metadata, Viewport } from "next";
import { Inter_Tight } from "next/font/google";
import "../globals.css";

// Egen ramme utenfor [lang] med vilje: adressen til et tilbud er hemmelig, og sporingen i [lang]/layout.tsx
// (Google, Meta, OpenAI) sender sideadressen videre. Ikke legg sporing her.
const interTight = Inter_Tight({ variable: "--font-inter-tight", subsets: ["latin"], weight: ["400", "500", "600", "700"] });

export const viewport: Viewport = { width: "device-width", initialScale: 1, colorScheme: "light" };

export const metadata: Metadata = {
  title: "Tilbud fra Verkstedpakken",
  icons: { icon: [{ url: "/favicon.svg?v=3", type: "image/svg+xml" }] },
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function TilbudLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nb">
      <body className={`${interTight.variable} antialiased`}>
        <div className="vp-side">{children}</div>
      </body>
    </html>
  );
}
