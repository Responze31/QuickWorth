export function ResultsSkeleton() {
  return (
    <div aria-hidden className="motion-safe:animate-pulse">
      <div className="mx-auto h-44 max-w-7xl px-4 py-8 sm:px-8">
        <div className="h-10 w-2/3 bg-line/60" />
        <div className="mt-4 h-5 w-1/3 bg-line/60" />
      </div>
      <div className="h-[26rem] bg-well md:h-[30rem]" />
    </div>
  );
}
