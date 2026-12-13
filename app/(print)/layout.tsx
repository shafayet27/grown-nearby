// Receipts and delivery notes: no site header or footer, so they print cleanly
export default function PrintLayout({ children }: { children: React.ReactNode }) {
  return <div className="flex-1 bg-white">{children}</div>;
}
