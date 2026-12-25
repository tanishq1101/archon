import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import { peek, remember } from "@/lib/cache";

/**
 * GET a resource. A path seen before shows its last response straight away and
 * refreshes in the background. `loading` is true whenever a request is running,
 * so show a skeleton only while there is no data.
 */
export function useResource(path, { initial = null, skip = false } = {}) {
  const key = skip ? null : path || null;
  const initialRef = useRef(initial);
  const [state, setState] = useState(() => ({ key, data: peek(key) ?? initial, loading: Boolean(key), error: null }));
  const controllerRef = useRef(null);

  // The path changed: never show one resource's data under another's name.
  let current = state;
  if (state.key !== key) {
    current = { key, data: peek(key) ?? initialRef.current, loading: Boolean(key), error: null };
    setState(current);
  }

  const reload = useCallback(async () => {
    controllerRef.current?.abort();
    if (!key) return undefined;
    const controller = new AbortController();
    controllerRef.current = controller;
    const update = (next) => setState((s) => (s.key === key ? { ...s, ...next } : s));
    update({ loading: true });
    try {
      const { data } = await api.get(key, { signal: controller.signal });
      if (controller.signal.aborted) return undefined;
      remember(key, data);
      update({ data, error: null, loading: false });
      return data;
    } catch (err) {
      if (!controller.signal.aborted) update({ error: errorMessage(err), loading: false });
      return undefined;
    }
  }, [key]);

  const setData = useCallback(
    (next) =>
      setState((s) => {
        if (s.key !== key) return s;
        const data = typeof next === "function" ? next(s.data) : next;
        if (key) remember(key, data);
        return { ...s, data };
      }),
    [key],
  );

  useEffect(() => {
    reload();
    return () => controllerRef.current?.abort();
  }, [reload]);

  return { data: current.data, setData, loading: current.loading, error: current.error, reload };
}
