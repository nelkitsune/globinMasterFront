import { useMemo } from "react";
import type { UseAsyncResult } from "@/hooks/useAsync";
import type { ContentItem } from "./ContentManager";

/** Adapta el resultado de una carga a la lista que muestra ContentManager. */
export function useMapped<T>(result: UseAsyncResult<T[]>, toItem: (value: T) => ContentItem | null): UseAsyncResult<ContentItem[]> {
  const { data } = result;
  // toItem se define en línea en cada página; la lista solo depende de los datos.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const items = useMemo(() => data?.map(toItem).filter((x): x is ContentItem => x !== null), [data]);
  return { ...result, data: items, setData: () => undefined };
}
