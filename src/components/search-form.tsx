type Props = {
  /** Full-screen type on the home page, one line above results. */
  compact: boolean;
  query: string;
  budget: string;
  onQueryChange: (value: string) => void;
  onBudgetChange: (value: string) => void;
  onSubmit: () => void;
};

const field =
  "min-w-0 bg-transparent font-black [word-spacing:0.08em] placeholder:text-current placeholder:opacity-55 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-search-cancel-button]:appearance-none";

export function SearchForm({
  compact,
  query,
  budget,
  onQueryChange,
  onBudgetChange,
  onSubmit,
}: Props) {
  const line = compact
    ? "border-b-2 border-shelf"
    : "border-b-[0.06em] border-ink";
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className={`flex flex-wrap items-baseline font-stretch-extra-condensed ${
        compact
          ? "grow gap-x-4 gap-y-3 text-3xl"
          : "gap-x-[0.25em] gap-y-[0.1em] text-[clamp(2.75rem,min(11.5vw,15svh),8.5rem)] leading-none tracking-tight"
      }`}
    >
      <label
        className={
          compact
            ? "flex min-w-0 grow basis-full items-baseline gap-2 md:basis-0"
            : "basis-full"
        }
      >
        <span className={compact ? "" : "block"}>Find</span>
        <input
          type="search"
          required
          maxLength={120}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="wireless headphones"
          className={`${field} ${line} w-full grow`}
        />
      </label>
      <label className="flex items-baseline gap-[0.2em]">
        <span>
          under<span className="sr-only"> (pounds, optional)</span>
        </span>
        <span className={`flex items-baseline ${line}`}>
          <span aria-hidden className="font-black">
            £
          </span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={budget}
            onChange={(event) => onBudgetChange(event.target.value)}
            placeholder="any"
            className={`${field} w-[3.2ch]`}
          />
        </span>
      </label>
      <button
        type="submit"
        className={`cursor-pointer rounded-md font-bold tracking-normal font-stretch-normal ${
          compact
            ? "bg-shelf px-5 py-2.5 text-base text-ink hover:bg-white max-md:ml-auto"
            : "bg-ink px-8 py-5 text-xl text-white hover:bg-black max-md:mt-5 max-md:w-full md:ml-auto md:self-center"
        }`}
      >
        Rank by value
      </button>
    </form>
  );
}
