import Header from "@/components/Header";
import Footer from "@/components/Footer";

// Shopping pages: the full header with categories and search, and the full footer
export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </>
  );
}
