import Link from "next/link";
import { PERIODS, type Range } from "@/lib/reports";

// Pick daily, weekly or monthly, and move between periods. Works without JavaScript.
export default function ReportControls({ basePath, range }: { basePath: string; range: Range }) {
  const href = (period: string, date: string) => `${basePath}?period=${period}&date=${date}`;
  const pill = "rounded-full border px-4 py-1.5 text-sm font-medium";

  return (
    <div className="mt-5 space-y-3 print:hidden">
      <nav aria-label="Report period" className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link
            key={p.key}
            href={href(p.key, range.date)}
            className={`${pill} ${p.key === range.period ? "border-green-700 bg-green-700 text-white" : "border-green-200 hover:bg-green-50"}`}
          >
            {p.label}
          </Link>
        ))}
      </nav>

      <div className="flex flex-wrap items-center gap-2">
        <Link href={href(range.period, range.prev)} className={`${pill} border-green-200 hover:bg-green-50`}>← Previous</Link>
        <Link href={href(range.period, range.next)} className={`${pill} border-green-200 hover:bg-green-50`}>Next →</Link>
        <form action={basePath} method="get" className="flex items-center gap-2 sm:ml-auto">
          <input type="hidden" name="period" value={range.period} />
          <label htmlFor="report-date" className="sr-only">Pick a date</label>
          <input id="report-date" type="date" name="date" defaultValue={range.date} className="rounded-xl border-2 border-green-200 px-3 py-1.5" />
          <button className={`${pill} border-green-700 text-green-700 hover:bg-green-50`}>Show</button>
        </form>
      </div>
    </div>
  );
}
