"use client";

export default function PrintButton({ label = "Print or save as PDF" }: { label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-full bg-green-700 px-6 py-2.5 font-semibold text-white hover:bg-green-800"
    >
      {label}
    </button>
  );
}
