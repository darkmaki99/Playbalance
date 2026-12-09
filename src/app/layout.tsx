import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PlayBalance",
  description: "Suis ton temps de jeu vidéo et trouve ton équilibre.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
