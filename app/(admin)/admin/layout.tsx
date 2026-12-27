import { Suspense } from "react";
import AdminShell from "@/components/AdminShell";
import PageSkeleton from "@/components/PageSkeleton";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
