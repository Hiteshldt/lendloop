"use client";

import {
  usePaginatedQuery,
  useQuery,
  type OptionalRestArgsOrSkip,
  type PaginatedQueryArgs,
  type PaginatedQueryReference,
} from "convex/react";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";
import { useEffect, useState } from "react";
import { useAccountReady } from "@/components/app/account-gate";

const SKIP = ["skip"] as const;

/**
 * useQuery for member-only data: waits until the member's profile exists,
 * returning undefined (the loading state) until then.
 */
export function useMemberQuery<Query extends FunctionReference<"query">>(
  query: Query,
  ...args: OptionalRestArgsOrSkip<Query>
): FunctionReturnType<Query> | undefined {
  const ready = useAccountReady();
  return useQuery(query, ...((ready ? args : SKIP) as OptionalRestArgsOrSkip<Query>));
}

export function useMemberPaginatedQuery<Query extends PaginatedQueryReference>(
  query: Query,
  args: PaginatedQueryArgs<Query>,
  options: { initialNumItems: number },
) {
  const ready = useAccountReady();
  return usePaginatedQuery(query, ready ? args : "skip", options);
}

/**
 * Like useMemberQuery, but keeps showing the previous result while new
 * arguments load, so changing a filter doesn't flash a loading skeleton.
 */
export function useStableMemberQuery<Query extends FunctionReference<"query">>(
  query: Query,
  args: FunctionArgs<Query>,
): FunctionReturnType<Query> | undefined {
  const ready = useAccountReady();
  const result = useQuery(query, ...((ready ? [args] : SKIP) as OptionalRestArgsOrSkip<Query>));
  const [last, setLast] = useState(result);
  // Adjusting state while rendering is React's documented way to remember a previous value.
  if (result !== undefined && result !== last) setLast(result);
  return result ?? last;
}

export function useDebouncedValue<T>(value: T, delayMs = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(id);
  }, [value, delayMs]);
  return debounced;
}
