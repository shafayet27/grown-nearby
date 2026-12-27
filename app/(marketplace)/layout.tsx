import Header from "@/components/Header";
import Footer from "@/components/Footer";
import FavouritesProvider from "@/components/FavouritesProvider";

// Shopping pages: the full header with categories and search, and the full footer
export default function MarketplaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <FavouritesProvider>
      <Header />
      <div className="flex-1">{children}</div>
      <Footer />
    </FavouritesProvider>
  );
}
