import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as SonnerToaster } from "@/components/ui/sonner";
import { ThemeProvider } from "@/components/oryxos/theme-provider";
import { QueryProvider } from "@/components/oryxos/query-provider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "OryxOS — Intelligent Workspace Platform",
  description:
    "All-in-one SaaS platform with CRM, HRM, project management, and more. Built for modern teams.",
  keywords: ["OryxOS", "SaaS", "CRM", "Workspace", "Project Management", "ERP", "HR"],
  authors: [{ name: "OryxOS Team" }],
  openGraph: {
    title: "OryxOS — Intelligent Workspace Platform",
    description:
      "Unify HR, ERP, CRM, Projects & Collaboration in one AI-powered multi-tenant platform.",
    siteName: "OryxOS",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OryxOS",
    description: "All-in-One Business Operating Platform",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} antialiased font-sans`}
      suppressHydrationWarning
    >
      <head suppressHydrationWarning>
        {/* CSP meta tag — allows YouTube/Vimeo embeds, external media */}
        <meta
          httpEquiv="Content-Security-Policy"
          content="default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob: https:; media-src 'self' https: blob: data:; frame-src 'self' https://www.youtube.com https://youtube.com https://player.vimeo.com https://*.youtube.com https://challenges.cloudflare.com; connect-src 'self' ws: wss: https:; base-uri 'self'; form-action 'self'"
        />
        {/* Inline script to set dark class before paint — avoids flash */}
        <script
          suppressHydrationWarning
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('oryxos-theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch(e) {}
              })();
            `,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground">
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            {children}
            <Toaster />
            <SonnerToaster position="top-right" richColors />
          </QueryProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
