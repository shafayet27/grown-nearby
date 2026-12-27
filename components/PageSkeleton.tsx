// What shows while a page is loading: soft grey placeholder shapes, with no words on screen.
// (Screen readers still hear "Loading".)
export default function PageSkeleton({ variant = "page" }: { variant?: "page" | "grid" | "form" | "block" }) {
  const bar = "rounded-lg bg-green-50";

  if (variant === "block") {
    return (
      <div aria-busy="true" className="animate-pulse">
        <span className="sr-only">Loading</span>
        <div className="h-28 rounded-2xl bg-green-50" />
      </div>
    );
  }

  if (variant === "form") {
    return (
      <main aria-busy="true" className="mx-auto w-full max-w-md animate-pulse px-4 py-10 sm:py-16">
        <span className="sr-only">Loading</span>
        <div className={`h-9 w-2/3 ${bar}`} />
        <div className={`mt-4 h-5 w-1/2 ${bar}`} />
        <div className={`mt-8 h-12 w-full ${bar}`} />
        <div className={`mt-4 h-12 w-full ${bar}`} />
        <div className="mt-6 h-12 w-full rounded-full bg-green-50" />
      </main>
    );
  }

  if (variant === "grid") {
    return (
      <main aria-busy="true" className="mx-auto max-w-7xl animate-pulse px-4 py-8">
        <span className="sr-only">Loading</span>
        <div className="h-48 rounded-3xl bg-green-50 sm:h-64" />
        <div className={`mt-8 h-8 w-48 ${bar}`} />
        <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i}>
              <div className="aspect-square rounded-2xl bg-green-50" />
              <div className={`mt-2 h-4 w-3/4 ${bar}`} />
              <div className={`mt-1.5 h-4 w-1/3 ${bar}`} />
            </div>
          ))}
        </div>
      </main>
    );
  }

  return (
    <main aria-busy="true" className="mx-auto max-w-5xl animate-pulse px-4 py-8 sm:py-12">
      <span className="sr-only">Loading</span>
      <div className={`h-9 w-1/3 ${bar}`} />
      <div className={`mt-3 h-5 w-1/2 ${bar}`} />
      <div className="mt-8 grid gap-3 sm:grid-cols-3">
        <div className="h-24 rounded-2xl bg-green-50" />
        <div className="h-24 rounded-2xl bg-green-50" />
        <div className="h-24 rounded-2xl bg-green-50" />
      </div>
      <div className="mt-6 h-56 rounded-2xl bg-green-50" />
    </main>
  );
}
