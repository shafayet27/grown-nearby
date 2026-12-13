import type { Metadata, Viewport } from "next";
import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SellerHeader from "@/components/SellerHeader";
import SellerFooter from "@/components/SellerFooter";
import SiteChrome from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: "Grown Nearby – home-grown food from Birmingham growers",
  description: "Buy and sell home-grown and organic food in Birmingham.",
  // Keeps test versions out of Google. Set ALLOW_INDEXING=true on the live site only.
  robots: process.env.ALLOW_INDEXING === "true" ? undefined : { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body className="flex min-h-screen flex-col">
        <SiteChrome header={<Header />} footer={<Footer />} sellerHeader={<SellerHeader />} sellerFooter={<SellerFooter />}>
          {children}
        </SiteChrome>
      </body>
    </html>
  );
}
