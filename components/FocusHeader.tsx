import Link from "next/link";
import { LockIcon } from "./icons";

// A minimal header for pages where the visitor has one job to do (sign in, check out)
export default function FocusHeader({
  backHref = "/",
  backLabel = "Back to shopping",
  secure = false,
}: {
  backHref?: string;
  backLabel?: string;
  secure?: boolean;
}) {
  return (
    <header className="border-b border-green-100 bg-white">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4">
        <Link href="/" className="text-xl font-extrabold tracking-tight text-green-700">
          Grown Nearby
        </Link>
        {secure && (
          <span className="hidden items-center gap-1.5 text-sm font-semibold text-green-900 sm:flex">
            <LockIcon /> Secure checkout
          </span>
        )}
        <Link href={backHref} className="text-sm font-semibold text-green-700 underline">
          {backLabel}
        </Link>
      </div>
    </header>
  );
}
