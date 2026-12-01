export default function DashboardLoading() {
  return (
    <div className="max-w-6xl mx-auto animate-pulse">
      <div className="mb-8">
        <div className="h-9 w-64 rounded-xl bg-brand-border/50 mb-2" />
        <div className="h-4 w-80 rounded-lg bg-brand-border/40" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-8">
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className="p-4 sm:p-5 rounded-2xl border border-brand-border bg-brand-surface"
          >
            <div className="w-10 h-10 rounded-xl bg-brand-border/50 mb-3" />
            <div className="h-7 w-16 rounded-lg bg-brand-border/50 mb-1.5" />
            <div className="h-3.5 w-24 rounded bg-brand-border/40" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="h-6 w-40 rounded-lg bg-brand-border/50 mb-4" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-20 rounded-xl border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
        <div className="space-y-3">
          <div className="h-6 w-32 rounded-lg bg-brand-border/50 mb-4" />
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-16 rounded-xl border border-brand-border bg-brand-surface"
            />
          ))}
        </div>
      </div>
    </div>
  );
}
