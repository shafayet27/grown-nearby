"use client";

import { usePathname } from "next/navigation";

// Pages where a seller (or the team) is working rather than shopping get a slimmer header and footer,
// like Amazon Seller Central and Etsy's Shop Manager.
const WORK_AREAS = ["/dashboard", "/sell/setup", "/admin"];

export default function SiteChrome({
  header,
  footer,
  sellerHeader,
  sellerFooter,
  children,
}: {
  header: React.ReactNode;
  footer: React.ReactNode;
  sellerHeader: React.ReactNode;
  sellerFooter: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const working = WORK_AREAS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <>
      {working ? sellerHeader : header}
      <div className="flex-1">{children}</div>
      {working ? sellerFooter : footer}
    </>
  );
}
