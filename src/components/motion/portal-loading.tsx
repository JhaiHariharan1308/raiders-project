/** In-portal skeleton shown while a portal page loads (keeps sidebar & header in place). */
export function PortalLoading() {
  return (
    <div role="status" aria-live="polite" className="animate-fade-in space-y-5">
      <div className="relative h-1 w-full overflow-hidden rounded-full bg-slate-200">
        <span className="loader-track absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400" />
      </div>
      <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200/80" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-slate-200/70" style={{ animationDelay: `${i * 90}ms` }} />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl bg-slate-200/60" />
      <span className="sr-only">Loading…</span>
    </div>
  );
}
