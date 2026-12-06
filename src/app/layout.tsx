import type { Metadata } from "next";
// globals.css phải đứng trước mọi import feature: thứ tự import CSS là thứ tự cascade,
// và CSS chung (ui.css) phải nạp trước CSS riêng của từng feature.
import "./globals.css";
import { AuthSessionProvider } from "@/features/auth";
import { nunito, serif } from "@/lib/fonts";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://masterenglish.app";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "MasterEnglish — Học có hướng. Tiến bộ có lý do.",
    template: "%s | MasterEnglish",
  },
  description:
    "Không gian học tiếng Anh và luyện TOEIC theo từng bước rõ ràng.",
  icons: { icon: "/icon.svg" },
  manifest: "/manifest.webmanifest",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="vi"
      className={`${nunito.variable} ${serif.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <body suppressHydrationWarning>
        <AuthSessionProvider>{children}</AuthSessionProvider>
      </body>
    </html>
  );
}
