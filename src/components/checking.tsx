import type { CSSProperties } from "react";
import type { Preview } from "@/lib/types";
import { Photo } from "./results";

/** The listings found so far. Those that fail the check slide away. */
export function Checking({ listings, kept }: { listings: Preview[]; kept: number[] | null }) {
  return (
    <div className="checking" aria-hidden>
      {listings.map((listing, i) => (
        <span
          key={i}
          className="checking-photo"
          data-out={(kept && !kept.includes(i)) || undefined}
          style={{ "--i": i } as CSSProperties}
        >
          <Photo product={listing} size={80} />
        </span>
      ))}
    </div>
  );
}
