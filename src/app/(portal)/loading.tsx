export default function PortalLoading() {
  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-7 w-52 rounded-xl bg-[var(--ts-surface-2)] animate-pulse" />
          <div className="h-3.5 w-72 rounded-lg bg-[var(--ts-surface-2)] animate-pulse" />
        </div>
        <div className="h-10 w-36 rounded-xl bg-[var(--ts-surface-2)] animate-pulse" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-5 space-y-3"
          >
            <div className="h-3 w-24 rounded bg-[var(--ts-surface-2)] animate-pulse" />
            <div className="h-7 w-32 rounded-lg bg-[var(--ts-surface-2)] animate-pulse" />
            <div className="h-2.5 w-28 rounded bg-[var(--ts-surface-2)] animate-pulse" />
          </div>
        ))}
      </div>

      <div className="h-72 rounded-2xl border border-[var(--ts-border)] bg-[var(--ts-surface)] p-6 space-y-4">
        <div className="h-4 w-44 rounded bg-[var(--ts-surface-2)] animate-pulse" />
        <div className="space-y-2.5">
          {[0, 1, 2, 3, 4].map((r) => (
            <div key={r} className="h-10 w-full rounded-xl bg-[var(--ts-surface-2)]/70 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  );
}
