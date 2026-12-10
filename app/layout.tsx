import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "FARAQA | Cyber Monitoring Operations", description: "Plan, validate and export fair weekly cyber-monitoring duty rosters with recovery-aware scheduling." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
