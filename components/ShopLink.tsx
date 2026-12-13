import Link from "next/link";
import { connection } from "next/server";
import { getSeller } from "@/lib/seller";

// "View shop" in the seller header (only when the person has a shop). Sits inside <Suspense>.
export default async function ShopLink() {
  await connection();
  const { shop } = await getSeller();
  if (!shop) return null;
  return (
    <Link href={`/shop/${shop.id}`} className="rounded-full px-3 py-2 hover:bg-green-50">
      View shop
    </Link>
  );
}
