import type { Product } from "./types";

type Row = [
  name: string,
  price: number,
  retailer: string,
  rating: number | null,
  unit_size: number | null,
  key_specs: string[],
];

const build = (unit_type: Product["unit_type"], rows: Row[]): Product[] =>
  rows.map(([name, price, retailer, rating, unit_size, key_specs]) => ({
    name,
    price,
    currency: "GBP",
    retailer,
    url: "https://example.com/",
    rating,
    unit_size,
    unit_type,
    key_specs,
  }));

/** Invented products, shops and prices. */
export const mockProducts: { keywords: string[]; products: Product[] }[] = [
  {
    keywords: ["headphone", "earbud"],
    products: build(null, [
      ["Marlow Tempo 3 over-ear headphones", 44.99, "Voltstore", 4.7, null, ["55 hour battery", "Noise cancelling", "Bluetooth 5.3"]],
      ["Pennant Loop on-ear headphones", 24.99, "Hartley Direct", 4.4, null, ["40 hour battery", "Bluetooth 5.2", "148g"]],
      ["Brackenfold B20 headphones", 17.5, "Pocket & Plug", 3.9, null, ["22 hour battery", "Bluetooth 5.0"]],
      ["Osier Quiet One headphones", 49, "Voltstore", 4.5, null, ["35 hour battery", "Noise cancelling", "Folds flat"]],
      ["Dunmere Studio Air headphones", 32, "Hartley Direct", 4.6, null, ["30 hour battery", "Bluetooth 5.3", "Works with a cable"]],
      ["Tarn Basic wireless headphones", 12.99, "Pocket & Plug", null, null, ["15 hour battery"]],
      ["Marlow Tempo Pro headphones", 89.99, "Voltstore", 4.8, null, ["60 hour battery", "Noise cancelling", "Spatial audio"]],
    ]),
  },
  {
    keywords: ["protein", "lentil", "staple"],
    products: build("g", [
      ["Oatfield dried red lentils 2kg", 3.6, "Greenway Foods", 4.7, 2000, ["24g protein per 100g", "Dried"]],
      ["Harrow Mill chickpeas 1kg", 2.15, "Greenway Foods", 4.6, 1000, ["20g protein per 100g", "Dried"]],
      ["Bellwether rolled oats 1.5kg", 2.4, "Cornerstone Market", 4.8, 1500, ["12g protein per 100g", "Wholegrain"]],
      ["Saltmarsh tuna chunks 4 x 145g", 3.95, "Cornerstone Market", 4.3, 580, ["25g protein per 100g", "In spring water"]],
      ["Kestrel Farm peanut butter 1kg", 5.25, "Larder & Co", 4.6, 1000, ["28g protein per 100g", "No added sugar"]],
      ["Fellside skyr yoghurt 450g", 1.85, "Cornerstone Market", 4.5, 450, ["11g protein per 100g", "Chilled"]],
      ["Harrow Mill whey protein 1kg", 21.99, "Larder & Co", 4.4, 1000, ["78g protein per 100g", "Vanilla"]],
    ]),
  },
  {
    keywords: ["ssd", "storage", "hard drive"],
    products: build("GB", [
      ["Quarry N2 NVMe SSD 2TB", 98, "Voltstore", 4.7, 2000, ["7,000 MB/s read", "PCIe 4.0", "5 year warranty"]],
      ["Quarry N2 NVMe SSD 1TB", 58, "Voltstore", 4.7, 1000, ["7,000 MB/s read", "PCIe 4.0", "5 year warranty"]],
      ["Ledger S1 SATA SSD 1TB", 49.99, "Hartley Direct", 4.5, 1000, ["550 MB/s read", "2.5 inch"]],
      ["Ledger S1 SATA SSD 500GB", 31.99, "Hartley Direct", 4.5, 500, ["550 MB/s read", "2.5 inch"]],
      ["Pocketstone portable SSD 1TB", 67.5, "Pocket & Plug", 4.6, 1000, ["1,050 MB/s read", "USB-C"]],
    ]),
  },
];
