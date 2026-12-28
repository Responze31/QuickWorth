type Props = {
  query: string;
  budget: string;
  onQueryChange: (value: string) => void;
  onBudgetChange: (value: string) => void;
  onSubmit: () => void;
};

const box =
  "flex h-11 items-center rounded-md border border-line bg-night px-3 focus-within:border-accent focus-within:ring-1 focus-within:ring-accent";
const input =
  "h-full w-full min-w-0 bg-transparent outline-none placeholder:text-muted [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-search-cancel-button]:appearance-none";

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
      className="grid grow grid-cols-[1fr_auto] items-end gap-3 sm:grid-cols-[1fr_9rem_auto]"
    >
      <label className="max-sm:col-span-2">
        <span className="mb-1 block text-sm text-muted">Product</span>
        <span className={box}>
          <input
            type="search"
            required
            maxLength={120}
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="What are you buying?"
            className={input}
          />
        </span>
      </label>
      <label>
        <span className="mb-1 block text-sm text-muted">Max budget</span>
        <span className={box}>
          <span className="mr-1 text-muted">£</span>
          <input
            type="number"
            inputMode="decimal"
            min="0.01"
            step="0.01"
            value={budget}
            onChange={(event) => onBudgetChange(event.target.value)}
            placeholder="No limit"
            className={input}
          />
        </span>
      </label>
      <button
        type="submit"
        className="h-11 cursor-pointer rounded-md bg-accent px-6 font-semibold text-night hover:bg-white"
      >
        Search
      </button>
    </form>
  );
}
