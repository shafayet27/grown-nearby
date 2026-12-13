import FocusHeader from "@/components/FocusHeader";
import FocusFooter from "@/components/FocusFooter";

// Checkout: a minimal header so buyers stay focused on paying
export default function CheckoutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <FocusHeader backHref="/basket" backLabel="Back to basket" secure />
      <div className="flex-1">{children}</div>
      <FocusFooter />
    </>
  );
}
