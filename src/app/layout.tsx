import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BillMeter — find the cheaper version of your LLM bill",
  description:
    "Free LLM cost audit. Describe what you run, see what it costs today, and what it should cost with the right model, caching, batch pricing and routing.",
  metadataBase: new URL("https://billmeter.vercel.app"),
  openGraph: {
    title: "BillMeter — find the cheaper version of your LLM bill",
    description:
      "Free LLM cost audit for teams paying for OpenAI, Anthropic, Gemini, Mistral, DeepSeek or open-weight APIs.",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-[var(--accent-ink)]"
        >
          Skip to the main content
        </a>
        {children}
      </body>
    </html>
  );
}
