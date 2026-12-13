import Link from "next/link";

export default function SellerFooter({ admin = false }: { admin?: boolean }) {
  return (
    <footer className="print:hidden mt-10 border-t border-green-100">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm text-green-900/70">
        <span>© 2026 Grown Nearby</span>
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          {admin ? (
            <a href="https://dashboard.stripe.com" target="_blank" rel="noreferrer" className="hover:underline">Stripe dashboard</a>
          ) : (
            <>
              <Link href="/help#sellers" className="hover:underline">Seller help</Link>
              <Link href="/seller-terms" className="hover:underline">Seller terms</Link>
              <Link href="/contact" className="hover:underline">Contact us</Link>
            </>
          )}
          <Link href="/" className="font-semibold text-green-700 hover:underline">Back to the marketplace</Link>
        </span>
      </div>
    </footer>
  );
}
