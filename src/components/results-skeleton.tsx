export function ResultsSkeleton() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="h-7 w-80 max-w-full rounded bg-panel" />
      <div className="mt-5 h-48 rounded-lg bg-panel" />
      <div className="mt-5 h-96 rounded-lg bg-panel" />
    </div>
  );
}
