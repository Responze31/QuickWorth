import { expect, test } from "vitest";
import { findShopPage } from "./shop-page";

const page = (title: string, link: string) => ({ organic: [{ title, link }] });
const find = (retailer: string, link: string, title = "Buy Acme Textures XY3 Kettle") =>
  findShopPage("Acme Textures Kettle XY3", retailer, page(title, link));

test("finds the product on the shop's own site", () => {
  for (const [shop, link] of [
    ["Argos", "https://www.argos.co.uk/product/1"],
    ["Currys Business", "https://business.currys.co.uk/p/1"],
    ["B&Q", "https://www.diy.com/departments/1"],
    ["Amazon.co.uk - Some Seller", "https://www.amazon.co.uk/dp/1"],
  ])
    expect(find(shop, link)).toBe(link);
});

test("rejects other shops, unsafe links, lists and different products", () => {
  expect(find("Argos", "https://www.argos-deals.co.uk/product/1")).toBeNull();
  expect(find("Designer Glasses", "https://designerglassesboutique.co.uk/p/1")).toBeNull();
  expect(find("Amazon.co.uk", "https://www.amazon.it/dp/1")).toBeNull();
  expect(find("Argos", "http://www.argos.co.uk/product/1")).toBeNull();
  expect(find("Argos", "https://www.argos.co.uk/browse/kettles")).toBeNull();
  expect(find("Argos", "https://www.argos.co.uk/product/1", "Acme Textures XY4 Kettle")).toBeNull();
  expect(findShopPage("Kettle", "Argos", null)).toBeNull();
});

test("prefers the plain product over a special version", () => {
  const organic = [
    { title: "Acme Oil Extra Virgin", link: "https://www.argos.co.uk/product/1" },
    { title: "Acme Oil", link: "https://www.argos.co.uk/product/2" },
  ];
  expect(findShopPage("Acme Oil", "Argos", { organic })).toBe("https://www.argos.co.uk/product/2");
});
