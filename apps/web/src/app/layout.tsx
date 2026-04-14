import type { Metadata } from "next";
import "./globals.css";
import { firaSans, firaCode } from "./fonts";
import { barlowCondensed, jetbrainsMono } from "./(landing)/fonts";

export const metadata: Metadata = {
  title: "TibuAI",
  description: "Triathlon analytics for athletes who demand precision",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="es"
      className={`h-full ${firaSans.variable} ${firaCode.variable} ${barlowCondensed.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <head />
      <body className="min-h-full bg-surface-0 text-text-1 grain">
        {children}
      </body>
    </html>
  );
}
