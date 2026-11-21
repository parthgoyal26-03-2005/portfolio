import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/next";
import { PROFILE } from "@/app/lib/portfolio";
import "./globals.css";

const bodyFont = Geist({
  subsets: ["latin"],
  variable: "--font-geist-sans",
  display: "swap",
});
const monoFont = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-geist-mono",
  display: "swap",
});
const displayFont = localFont({
  src: "./fonts/Satoshi-Variable.woff2",
  variable: "--font-satoshi",
  weight: "300 900",
  style: "normal",
  display: "swap",
  fallback: ["Arial", "sans-serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.parthspace.in"),
  title: {
    default: "Parth Goyal | Software Engineer & Product Builder",
    template: "%s | Parth Goyal",
  },
  description: PROFILE.description,
  alternates: { canonical: "/" },
  icons: { icon: "/parthlogo.png", apple: "/parthlogo.png" },
  openGraph: {
    title: "Parth Goyal | Software Engineer & Product Builder",
    description: PROFILE.description,
    url: "/",
    siteName: "ParthSpace",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Parth Goyal - Software Engineer & Product Builder",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Parth Goyal | Software Engineer & Product Builder",
    description: PROFILE.description,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${bodyFont.variable} ${monoFont.variable} ${displayFont.variable}`}>
      <body>
        {children}
        {process.env.VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}
