export async function askSerper(kind: "shopping" | "search", query: string): Promise<unknown> {
  const response = await fetch(`https://google.serper.dev/${kind}`, {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, gl: "gb", hl: "en", location: "United Kingdom" }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Serper returned ${response.status}`);
  return response.json();
}
