import type { Metadata } from "next";
import "./globals.css";
import { ReactNode } from "react";

export const metadata: Metadata = {
  title: "AI Cold Caller CRM",
  description:
    "Commercial acquisition CRM with autonomous AI cold calling via OpenAI Realtime.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">
        <div className="min-h-screen bg-slate-100">
          <header className="border-b bg-white">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-500">
                  Skyline Ventures Acquisition Ops
                </p>
                <h1 className="text-2xl font-bold text-slate-900">AI Cold Caller Command Center</h1>
              </div>
              <div className="text-right text-sm text-slate-500">
                <p>Realtime AI Caller powered by OpenAI</p>
                <p>Commercial property acquisition CRM</p>
              </div>
            </div>
          </header>
          <main className="mx-auto max-w-7xl px-6 py-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
