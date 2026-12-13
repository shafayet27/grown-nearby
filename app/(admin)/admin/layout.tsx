import { Suspense } from "react";
import AdminShell from "@/components/AdminShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-green-900/70">Loading…</div>}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
