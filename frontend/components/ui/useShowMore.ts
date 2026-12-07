"use client";

import { useState } from "react";
import { TABLE_PAGE_SIZE } from "@/lib/site";

/**
 * Rows shown at once in a long table: TABLE_PAGE_SIZE, "Show more" adds the
 * next batch; a new list (another object) starts from the first batch again.
 */
export function useShowMore(list: unknown) {
  const [more, setMore] = useState({ of: list, limit: TABLE_PAGE_SIZE });
  const limit = more.of === list ? more.limit : TABLE_PAGE_SIZE;
  return {
    limit,
    showMore: () => setMore({ of: list, limit: limit + TABLE_PAGE_SIZE }),
  };
}
