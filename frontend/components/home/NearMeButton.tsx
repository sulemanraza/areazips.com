"use client";

import type { ReactNode } from "react";
import { NEAR_ME_EVENT, type NearMeDetail } from "@/lib/ui/events";

type Props = { miles: number; className?: string; children: ReactNode };

/**
 * Asks the radius tool (same page) to search around the user's location.
 * Location is only requested after this click, never on page load.
 */
export function NearMeButton({ miles, className = "btn", children }: Props) {
  return (
    <button
      type="button"
      className={className}
      data-near-me={miles}
      onClick={() =>
        window.dispatchEvent(
          new CustomEvent<NearMeDetail>(NEAR_ME_EVENT, { detail: { miles } }),
        )
      }
    >
      {children}
    </button>
  );
}
