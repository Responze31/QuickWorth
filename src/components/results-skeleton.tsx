export function ResultsSkeleton() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="h-8 w-72 max-w-full rounded bg-tint" />
      <div className="mt-3 mb-8 h-5 w-96 max-w-full rounded bg-tint" />
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          className="flex items-center gap-6 border-t border-line py-5"
        >
          <div className="grow">
            <div className="h-5 w-3/5 rounded bg-tint" />
            <div className="mt-3 h-4 w-2/5 rounded bg-tint" />
          </div>
          <div className="h-16 w-28 rounded-md bg-tint" />
        </div>
      ))}
    </div>
  );
}
