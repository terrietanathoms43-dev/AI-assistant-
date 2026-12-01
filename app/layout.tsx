import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/shell/theme-provider";
import "./globals.css";
const sans = Geist({ subsets: ["latin"], variable: "--font-geist-sans" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
export const metadata: Metadata = { title: { default: "Bubbli", template: "%s · Bubbli" }, description: "Stay in the loop. Your conversations, connected.", icons: {icon:"/bubbli-icon.svg"} };
export default function RootLayout({children}: Readonly<{children: React.ReactNode}>) {
 return <html lang="en" suppressHydrationWarning><body className={sans.variable + " " + mono.variable}><ThemeProvider>{children}</ThemeProvider></body></html>;
}
