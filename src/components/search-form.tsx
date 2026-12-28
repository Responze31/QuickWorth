type Props = {
  query: string;
  budget: string;
  onQueryChange: (value: string) => void;
  onBudgetChange: (value: string) => void;
  onSubmit: () => void;
};

const field =
  "min-w-0 bg-transparent pb-1 font-extrabold placeholder:font-medium placeholder:text-ink/60 focus-visible:bg-white/60";

export function SearchForm({
  query,
  budget,
  onQueryChange,
  onBudgetChange,
  onSubmit,
}: Props) {
  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-6 text-3xl font-stretch-condensed sm:text-5xl"
    >
      <label className="flex min-w-0 grow basis-full items-baseline gap-3 md:basis-0">
        <span>Find</span>
        <input
          type="search"
          required
          maxLength={120}
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="wireless headphones"
          className={`${field} w-full grow border-b-4 border-ink [&::-webkit-search-cancel-button]:appearance-none`}
        />
      </label>
      <label className="flex items-baseline gap-3">
        <span>
          under<span className="sr-only"> (pounds, optional)</span>
        </span>
        <span className="flex items-baseline border-b-4 border-ink">
          <span aria-hidden className="font-extrabold">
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
            className={`${field} w-[3.5ch] [appearance:textfield] sm:w-[4ch] [&::-webkit-inner-spin-button]:appearance-none`}
          />
        </span>
      </label>
      <button
        type="submit"
        className="w-full cursor-pointer rounded-md bg-ink px-6 py-3.5 text-lg font-bold text-white font-stretch-normal hover:bg-black sm:w-auto"
      >
        Rank by value
      </button>
    </form>
  );
}
