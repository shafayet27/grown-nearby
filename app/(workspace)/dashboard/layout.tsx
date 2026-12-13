import { Suspense } from "react";
import DashboardShell from "@/components/DashboardShell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-10 text-green-900/70">Loading…</div>}>
      <DashboardShell>{children}</DashboardShell>
    </Suspense>
  );
}
