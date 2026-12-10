import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "Faraqa | Cyber Monitoring Scheduler", description: "Generate, validate and publish monthly cyber monitoring duty rosters." };
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) { return <html lang="en"><body>{children}</body></html>; }
