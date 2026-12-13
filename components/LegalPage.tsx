import Link from "next/link";
import { business, unfilledFields } from "@/lib/business";
import type { Block, LegalDoc } from "@/lib/legal/types";

function renderBlock(b: Block, i: number) {
  if (typeof b === "string") return <p key={i}>{b}</p>;
  if ("list" in b) {
    return (
      <ul key={i} className="list-disc space-y-1.5 pl-6">
        {b.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  if ("note" in b) {
    return (
      <p key={i} className="rounded-xl bg-green-50 p-4 text-sm">
        {b.note}
      </p>
    );
  }
  return (
    <p key={i} className="flex flex-wrap gap-x-5 gap-y-1">
      {b.links.map((l) => (
        <Link key={l.href} href={l.href} className="font-semibold text-green-700 underline">
          {l.label}
        </Link>
      ))}
    </p>
  );
}

export default function LegalPage({ doc }: { doc: LegalDoc }) {
  const missing = unfilledFields();

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <h1 className="text-3xl font-extrabold text-green-900 sm:text-4xl">{doc.title}</h1>
      <p className="mt-2 text-sm text-green-900/70">Last updated {business.lastUpdated}</p>

      {missing.length > 0 && (
        <p role="note" className="mt-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Draft for review.</strong> This page has not been checked by a solicitor yet, and some business details
          are still in [BRACKETS]. It should not go live until both are done.
        </p>
      )}

      {doc.intro && <p className="mt-6 text-lg">{doc.intro}</p>}

      {doc.sections.length > 4 && (
        <nav aria-label="Contents" className="mt-6 rounded-2xl bg-green-50 p-5">
          <h2 className="font-bold">On this page</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {doc.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-green-700 underline">{s.title}</a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-8 space-y-10 leading-relaxed">
        {doc.sections.map((s) => (
          <section key={s.id} id={s.id} className="scroll-mt-24">
            <h2 className="text-xl font-bold text-green-900 sm:text-2xl">{s.title}</h2>
            <div className="mt-3 space-y-3">{s.body.map(renderBlock)}</div>
          </section>
        ))}
      </div>
    </main>
  );
}
