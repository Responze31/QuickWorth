/** Sets the pence small and raised, like a shelf-edge label. */
export function ShelfPrice({ text }: { text: string }) {
  const [, pounds, pence] = text.match(/^(£[\d,]+)(\.\d+)$/) ?? [];
  if (!pounds) return text;
  return (
    <>
      {pounds}
      <span className="align-[0.75em] text-[0.45em]">{pence}</span>
    </>
  );
}
