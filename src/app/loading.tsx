/** Premium route-transition loading screen (shown while a page segment streams in). */
export default function Loading() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="hero-immersive fixed inset-0 z-[80] flex flex-col items-center justify-center gap-6 text-white"
    >
      <div className="hero-grid-overlay pointer-events-none absolute inset-0 opacity-40" />
      <div className="animate-blob pointer-events-none absolute top-1/3 left-1/3 h-64 w-64 rounded-full bg-emerald-500/20 blur-3xl" />
      <div className="relative flex flex-col items-center gap-5">
        <div className="relative h-16 w-16">
          <span className="animate-ping-soft absolute inset-0 rounded-2xl bg-emerald-500/40" />
          <span className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-600 text-xl font-black shadow-xl shadow-emerald-500/30">
            D
          </span>
        </div>
        <p className="text-sm font-semibold tracking-[0.3em] text-emerald-200 uppercase">Drivarz</p>
        <div className="relative h-1 w-48 overflow-hidden rounded-full bg-white/10">
          <span className="loader-track absolute inset-y-0 left-0 w-1/3 rounded-full bg-gradient-to-r from-emerald-400 via-teal-300 to-amber-300" />
        </div>
        <span className="sr-only">Loading…</span>
      </div>
    </div>
  );
}
