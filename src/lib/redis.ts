import { createHash } from "node:crypto";

const DAY = 86_400;

async function redis(...commands: (string | number)[][]) {
  const response = await fetch(`${process.env.UPSTASH_REDIS_REST_URL}/multi-exec`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.UPSTASH_REDIS_REST_TOKEN}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(2_000),
  });
  if (!response.ok) throw new Error(`Upstash returned ${response.status}`);
  return ((await response.json()) as { result: unknown }[]).map((r) => r.result);
}

/** Returns the saved value, or runs `load` and saves it, for a day unless told otherwise. Search still works if Redis is down. */
export async function cached<T>(
  name: string,
  input: unknown,
  load: () => Promise<T>,
  days = 1,
): Promise<T> {
  const hash = createHash("sha256").update(JSON.stringify(input)).digest("hex");
  const key = `${name}:${hash}`;
  const failed = (error: unknown) => console.error("Cache unavailable:", error);

  const [hit] = await redis(["GET", key]).catch((error) => (failed(error), [null]));
  if (typeof hit === "string") return JSON.parse(hit);
  const value = await load();
  await redis(["SET", key, JSON.stringify(value), "EX", days * DAY]).catch(failed);
  return value;
}

/** Adds to today's total and returns it. Zero when Redis is down, so search keeps working. */
export async function addToday(name: string, amount: number) {
  const key = `${name}:${new Date().toISOString().slice(0, 10)}`;
  try {
    const [total] = await redis(["INCRBY", key, amount], ["EXPIRE", key, 2 * DAY]);
    return Number(total);
  } catch (error) {
    console.error("Daily total unavailable:", error);
    return 0;
  }
}

/** Counts one search for this visitor. False once they pass the hourly limit. */
export async function withinLimit(ip: string, limit = 20) {
  const key = `limit:${ip}:${Math.floor(Date.now() / 3_600_000)}`;
  try {
    const [count] = await redis(["INCR", key], ["EXPIRE", key, 3_600]);
    return Number(count) <= limit;
  } catch (error) {
    console.error("Rate limit unavailable:", error);
    return true;
  }
}
