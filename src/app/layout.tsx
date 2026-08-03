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
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "OryxOS — All-in-One Business Operating Platform",
  description:
    "OryxOS is a multi-tenant SaaS platform unifying HR, ERP, CRM, Projects, Collaboration, and Business Operations with AI automation and scalable microservices.",
  keywords: [
    "OryxOS",
    "SaaS",
    "HR",
    "ERP",
    "CRM",
    "Project Management",
    "Collaboration",
    "Business Operations",
    "Multi-tenant",
  ],
  authors: [{ name: "OryxOS Team" }],
  openGraph: {
    title: "OryxOS — All-in-One Business Operating Platform",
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
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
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
