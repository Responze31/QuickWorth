import { beforeEach, expect, test, vi } from "vitest";
import { search } from "./search";
import { BusyError, askSerper } from "./serper";

const store = vi.hoisted(() => new Map<string, unknown>());
vi.mock("./redis", () => ({
  cached: (_name: string, _input: unknown, load: () => unknown) => load(),
  recall: async (name: string, input: unknown) => store.get(name + JSON.stringify(input)) ?? null,
  save: async (name: string, input: unknown, value: unknown) =>
    void store.set(name + JSON.stringify(input), value),
}));
vi.mock("./serper", () => ({ BusyError: class extends Error {}, askSerper: vi.fn() }));

const row = (title: string, price: string) => ({ title, price, source: title, link: `https://a.co/${price}` });
const shopping = [row("Acme kettle", "£20.00"), row("Kettle lid", "£3.00")];
const answer = {
  specific: false,
  listings: ["same", "accessory"].map((kind, index) => ({
    index, kind, amount: null, unit: null, pack: null, key_specs: [],
  })),
};
const llm = (ok: boolean) =>
  vi.stubGlobal("fetch", async () =>
    ok
      ? Response.json({ choices: [{ message: { content: JSON.stringify(answer) } }] })
      : Response.json({}, { status: 429 }),
  );

beforeEach(() => {
  store.clear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.mocked(askSerper).mockReset().mockResolvedValue({ shopping });
  llm(true);
});

test("sends the listings, then the ones that passed, before the results", async () => {
  const steps: unknown[] = [];
  const reply = await search("kettle", null, "same", (step) => steps.push(step));
  expect(steps).toMatchObject([{ listings: [{ name: "Acme kettle" }, { name: "Kettle lid" }] }, { kept: [0] }]);
  expect(reply.products.map((p) => p.name)).toEqual(["Acme kettle"]);
  expect(reply.savedOn).toBeNull();
});

test("shows older results when credits run out, and applies the new budget to them", async () => {
  await search("kettle", null, "same", () => {});
  vi.mocked(askSerper).mockRejectedValue(new BusyError());
  const reply = await search("kettle", 10, "same", () => {});
  expect(reply.savedOn).toMatch(/^\d{4}-\d\d-\d\d$/);
  expect(reply.products).toEqual([]);
  expect(reply.closest?.price).toBe(20);
  await expect(search("never searched", null, "same", () => {})).rejects.toThrow(BusyError);
});

test("marks listings as unchecked when the LLM fails and nothing is saved", async () => {
  llm(false);
  const reply = await search("kettle", null, "same", () => {});
  expect(reply.checked).toBe(false);
  expect(reply.products).toHaveLength(2);
});
