import type { Metadata } from "next";
import { Doto, IBM_Plex_Mono, JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

// MATRIX type system (spec section 3).
const doto = Doto({ variable: "--font-doto", subsets: ["latin"], weight: ["700", "900"] });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Depth1.0",
  description: "Depth1.0 market, strategy and fund dashboard",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-color-mode="matrix"
      className={`${doto.variable} ${plexMono.variable} ${spaceGrotesk.variable} ${jetbrainsMono.variable} h-full`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
