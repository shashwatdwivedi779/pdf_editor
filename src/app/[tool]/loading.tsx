export default function ToolLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6 animate-pulse">
      {/* Breadcrumb + Header Skeleton */}
      <div className="h-4 w-40 rounded bg-muted" />
      <div className="flex items-start gap-4">
        <div className="h-12 w-12 shrink-0 rounded-2xl bg-muted" />
        <div className="space-y-2 flex-1 max-w-xl">
          <div className="h-8 w-72 rounded-xl bg-muted" />
          <div className="h-4 w-full rounded bg-muted" />
        </div>
      </div>

      {/* Main Tool Workspace Skeleton */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1fr_300px]">
        <div className="rounded-2xl border border-border bg-card p-6 space-y-6">
          <div className="flex h-52 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/40 space-y-3">
            <div className="h-12 w-12 rounded-2xl bg-muted" />
            <div className="h-4 w-56 rounded bg-muted" />
            <div className="h-9 w-32 rounded-lg bg-muted" />
          </div>
          <div className="h-24 rounded-xl bg-muted/50" />
          <div className="h-11 w-48 rounded-xl bg-muted" />
        </div>
        <div className="hidden xl:block h-72 rounded-xl border border-dashed border-border bg-card/60" />
      </div>
    </div>
  );
}
