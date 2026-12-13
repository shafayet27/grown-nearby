import SellerHeader from "@/components/SellerHeader";
import SellerFooter from "@/components/SellerFooter";

// The team area: the same slim header and footer as the shop manager
export default function AdminGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SellerHeader badge="Admin" showShopLink={false} />
      <div className="flex-1">{children}</div>
      <SellerFooter admin />
    </>
  );
}
