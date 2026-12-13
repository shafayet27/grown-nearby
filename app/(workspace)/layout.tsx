import SellerHeader from "@/components/SellerHeader";
import SellerFooter from "@/components/SellerFooter";

// Seller and team pages: a slim header and footer
export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SellerHeader />
      <div className="flex-1">{children}</div>
      <SellerFooter />
    </>
  );
}
