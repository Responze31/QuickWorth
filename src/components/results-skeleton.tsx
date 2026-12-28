export function ResultsSkeleton() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="h-72 rounded-xl bg-line" />
      <div className="mt-10 rounded-xl bg-white px-5 md:px-8">
        {Array.from({ length: 5 }, (_, i) => (
          <div
            key={i}
            className="flex items-center gap-6 border-line py-6 not-first:border-t"
          >
            <div className="h-10 w-24 rounded bg-tint" />
            <div className="h-5 w-1/3 rounded bg-tint" />
            <div className="ml-auto h-5 w-1/4 rounded bg-tint" />
          </div>
        ))}
      </div>
    </div>
  );
}
