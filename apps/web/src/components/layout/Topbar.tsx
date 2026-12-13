export function Topbar() {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-slate-800/80 bg-slate-950/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <h1 className="text-sm font-semibold text-slate-100 sm:text-base">
          NEXUS Command Center
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-300">
          <span
            className="h-1.5 w-1.5 rounded-full bg-emerald-400"
            aria-hidden="true"
          />
          Local Dev
        </span>

        <div
          className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800 text-xs font-semibold text-slate-200"
          title="Developer Profile"
          aria-label="User avatar placeholder"
        >
          VS
        </div>
      </div>
    </header>
  );
}
