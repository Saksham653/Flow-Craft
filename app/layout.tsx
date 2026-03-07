// app/layout.tsx

import type { Metadata } from "next";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "@/components/ui/toaster";
import "./globals.css";

export const metadata: Metadata = {
  title: "FlowCraft — AI Content Pipeline Platform",
  description:
    "Chain AI stages into intelligent content pipelines. Each step refines the last — producing what a single prompt never could.",
  keywords: ["AI writing", "content pipeline", "blog generator", "AI SaaS"],
  openGraph: {
    title: "FlowCraft",
    description: "AI-powered multi-stage content pipelines",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProvider>
      <html lang="en" suppressHydrationWarning>
        <head>
          <link rel="preconnect" href="https://fonts.googleapis.com" />
          <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
          <link
            href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;600;700;800&family=IBM+Plex+Mono:wght@300;400;500&family=Outfit:wght@300;400;500;600&display=swap"
            rel="stylesheet"
          />
        </head>
        <body>
          <main className="min-h-screen flex flex-col">
            <div className="flex-1">{children}</div>

            {/* Global Copyright Footer */}
            <footer className="py-6 border-t border-border/50 bg-bg mt-auto">
              <div className="max-w-5xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-2 text-text3 text-[13px] font-medium">
                <p>© {new Date().getFullYear()} saksham srivastava. All rights reserved.</p>
                <a
                  href="mailto:sakshamsrivastava7000@gmail.com"
                  className="hover:text-amber transition-colors flex items-center gap-1.5"
                >
                  <span className="opacity-70">✉</span>
                  sakshamsrivastava7000@gmail.com
                </a>
              </div>
            </footer>
          </main>
          <Toaster />
        </body>
      </html>
    </ClerkProvider>
  );
}
