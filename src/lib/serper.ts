import { addToday } from "./redis";

const CREDITS = { shopping: 2, search: 1 };

/** Stops a busy day, or someone abusing the site, from using up every credit. Raise it after buying more. */
const DAILY_CREDITS = 300;

export class BusyError extends Error {}

/** Most answers take 1 to 3 seconds, so a stalled request is worth starting again. */
export const askSerper = (kind: keyof typeof CREDITS, query: string): Promise<unknown> =>
  request(kind, query, 6_000).catch((error) => {
    if (error instanceof BusyError) throw error;
    console.error("Asking Serper again:", error);
    return request(kind, query, 8_000);
  });

async function request(kind: keyof typeof CREDITS, query: string, timeout: number) {
  if ((await addToday("credits", CREDITS[kind])) > DAILY_CREDITS)
    throw new BusyError("Daily Serper credits used up");

  const response = await fetch(`https://google.serper.dev/${kind}`, {
    method: "POST",
    headers: {
      "X-API-KEY": process.env.SERPER_API_KEY!,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ q: query, gl: "gb", hl: "en", location: "United Kingdom" }),
    signal: AbortSignal.timeout(timeout),
  });
  if (!response.ok) throw new Error(`Serper returned ${response.status}`);
  return response.json();
}
