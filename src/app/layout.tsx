import type { Metadata } from "next";
import { AppShell } from "@/components/layout/AppShell";
import { getMainSiteUrl } from "@/lib/portals";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TITLE } from "@/lib/seo";
import { AntdProvider } from "@/providers/AntdProvider";
import { AuthProvider } from "@/providers/AuthProvider";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(getMainSiteUrl("/")),
  applicationName: SITE_NAME,
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    locale: "mn_MN",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: SITE_TITLE }],
  },
  twitter: { card: "summary_large_image" },
  // Search Console-ийн баталгаажуулалт (Vercel env, заавал биш)
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
  icons: {
    icon: [{ url: "/logo-mark.png", type: "image/png" }],
    apple: [{ url: "/logo-mark.png", type: "image/png" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="mn" className="h-full">
      <body className="min-h-full antialiased">
        <AntdProvider>
          <AuthProvider>
            <AppShell>{children}</AppShell>
          </AuthProvider>
        </AntdProvider>
      </body>
    </html>
  );
}
