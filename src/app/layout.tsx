import type { Metadata, Viewport } from "next";
import "./globals.css";
import { brandConfig } from "@/lib/config/brand";
import { ToastProvider } from "@/components/ui/toast";
import { MotionEffects } from "@/components/motion/motion-effects";

function safeMetadataBase(): URL | undefined {
  try {
    return new URL(brandConfig.appUrl);
  } catch {
    return undefined;
  }
}

export const metadata: Metadata = {
  metadataBase: safeMetadataBase(),
  title: {
    default: `${brandConfig.name} — ${brandConfig.tagline}`,
    template: `%s | ${brandConfig.name}`,
  },
  description: brandConfig.shortDescription,
  keywords: [
    "acting driver",
    "call driver",
    "driver for my car",
    "Tamil Nadu acting driver",
    "outstation driver",
    "Chennai",
    "Coimbatore",
    "Madurai",
    "Namakkal",
  ],
  openGraph: {
    type: "website",
    siteName: brandConfig.name,
    title: `${brandConfig.name} — ${brandConfig.tagline}`,
    description: brandConfig.shortDescription,
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#0a1220",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>
          {children}
          <MotionEffects />
        </ToastProvider>
      </body>
    </html>
  );
}
