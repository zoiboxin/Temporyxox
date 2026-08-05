import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "OryxOS Control Panel — Platform Administration",
  description: "System administration and infrastructure management.",
};

export default function CPanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="bg-[#F3F2F1] dark:bg-[#1b1a19] min-h-screen">{children}</div>;
}
