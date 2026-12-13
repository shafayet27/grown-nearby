import Link from "next/link";

export default function FocusFooter() {
  return (
    <footer className="mt-10 border-t border-green-100">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-4 text-sm text-green-900/70">
        <span>© 2026 Grown Nearby</span>
        <span className="flex flex-wrap gap-x-5 gap-y-1">
          <Link href="/coming-soon" className="hover:underline">Terms</Link>
          <Link href="/coming-soon" className="hover:underline">Privacy</Link>
          <Link href="/coming-soon" className="hover:underline">Help</Link>
        </span>
      </div>
    </footer>
  );
}
