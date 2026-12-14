import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/src/lib/utils";
import { getSite, getSiteMetadata } from "@/src/lib/site";
import CookieConsent from "./cookie-consent";
import { Analytics } from "@vercel/analytics/next";
import { Suspense } from "react";

const inter = Inter({subsets:['latin'],variable:'--font-sans'});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  return getSiteMetadata(await getSite());
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const isVercel = Boolean(process.env.VERCEL);

  return (
    <html
      lang="id"
      className={cn("h-full", "antialiased", geistSans.variable, geistMono.variable, "font-sans", inter.variable)}
    >
      <body className="min-h-full flex flex-col">{children}<Suspense fallback={null}><CookieConsent /></Suspense>{isVercel && <Analytics />}</body>
    </html>
  );
}
