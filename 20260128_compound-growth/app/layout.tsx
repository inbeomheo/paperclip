import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar, Header, MobileNav } from "@/components/layout";
import { QuickCapture } from "@/components/quick-capture";
import { FocusModeOverlay } from "@/components/focus";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "복리 성장 - 개인 지식 OS",
  description: "매일 10분 투자로 복리로 성장하는 개인 지식 OS",
  manifest: "/manifest.json",
  themeColor: "#3b82f6",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "복리 성장",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}
      >
        <Providers>
          <div className="flex min-h-screen bg-gray-50 dark:bg-gray-900">
            <Sidebar />
            <MobileNav />
            <div className="flex-1 lg:pl-64">
              <div className="hidden lg:block">
                <Header />
              </div>
              <main className="p-4 pt-16 lg:pt-0 lg:p-6">{children}</main>
            </div>
            <QuickCapture />
            <FocusModeOverlay />
          </div>
        </Providers>
      </body>
    </html>
  );
}
