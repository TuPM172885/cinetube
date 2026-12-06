import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import BottomNav, { BottomNavView } from "@/components/layout/BottomNav";
import { Suspense } from "react";
import { ToastProvider } from "@/components/ui/Toast";
import LazyCronPing from "@/components/layout/LazyCronPing";
import ServiceWorkerRegister from "@/components/layout/ServiceWorkerRegister";
import { env } from "@/lib/env";
import "./globals.css";

const beVietnam = Be_Vietnam_Pro({
  variable: "--font-be-vietnam",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  // 5 weights × 2 subsets is ~14 files: preloading them all took the bandwidth the hero image (the
  // LCP) needs on a slow phone connection. The size-adjusted fallback keeps the swap from shifting.
  preload: false,
});

export const metadata: Metadata = {
  metadataBase: new URL(env.SITE_URL),
  title: {
    default: "CineTube — Xem phim hợp pháp từ YouTube",
    template: "%s | CineTube",
  },
  description:
    "Kho phim tổng hợp từ các kênh YouTube chính chủ, phát trực tiếp bằng trình phát YouTube. Miễn phí, hợp pháp, giao diện tiếng Việt.",
  applicationName: "CineTube",
  openGraph: { siteName: "CineTube", locale: "vi_VN", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#0e0f13",
  colorScheme: "dark",
  // Draw under the notch / home indicator; header, footer and bottom nav pad with safe-area insets.
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" className={`${beVietnam.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col pb-[calc(3.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <a
          href="#main"
          className="sr-only z-50 rounded-md bg-accent px-4 py-2 font-semibold text-accent-foreground focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Bỏ qua đến nội dung chính
        </a>
        <ToastProvider>
          <Header />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            {children}
          </main>
          <Footer />
          <Suspense fallback={<BottomNavView location={null} />}>
            <BottomNav />
          </Suspense>
          <LazyCronPing />
          <ServiceWorkerRegister />
        </ToastProvider>
      </body>
    </html>
  );
}
