export default function RootLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 space-y-8 animate-pulse">
      <div className="mx-auto max-w-2xl space-y-4 text-center">
        <div className="mx-auto h-6 w-52 rounded-full bg-muted" />
        <div className="mx-auto h-11 w-3/4 rounded-xl bg-muted" />
        <div className="mx-auto h-5 w-2/3 rounded-lg bg-muted" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-44 rounded-2xl border border-border bg-card p-5 space-y-3">
            <div className="h-11 w-11 rounded-xl bg-muted" />
            <div className="h-5 w-2/3 rounded bg-muted" />
            <div className="h-4 w-full rounded bg-muted" />
          </div>
        ))}
      </div>
    </div>
  );
}
