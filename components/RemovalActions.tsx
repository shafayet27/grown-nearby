"use client";

import ModerationForm from "@/components/ModerationForm";
import { approveRemoval, declineRemoval } from "@/app/admin/actions";

export default function RemovalActions({ id }: { id: string }) {
  return (
    <div className="flex flex-wrap items-start gap-3">
      <ModerationForm action={approveRemoval} id={id} label="Delete account" reasonLabel="Note for your records (this can’t be undone)" danger />
      <ModerationForm action={declineRemoval} id={id} label="Decline" reasonLabel="Reason (the seller is told this)" />
    </div>
  );
}
