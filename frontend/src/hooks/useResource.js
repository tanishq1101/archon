import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";

/** GET a resource with AbortController race-condition protection and clean skip reset. */
export function useResource(path, { initial = null, skip = false } = {}) {
  const initialRef = useRef(initial);
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!skip && Boolean(path));
  const [error, setError] = useState(null);
  const controllerRef = useRef(null);

  const reload = useCallback(async () => {
    controllerRef.current?.abort();
    if (skip || !path) {
      setData(initialRef.current);
      setLoading(false);
      setError(null);
      return initialRef.current;
    }
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    try {
      const res = await api.get(path, { signal: controller.signal });
      if (controller.signal.aborted) return undefined;
      setData(res.data);
      setError(null);
      return res.data;
    } catch (err) {
      if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError" || controller.signal.aborted) {
        return undefined;
      }
      setError(errorMessage(err));
      return undefined;
    } finally {
      if (controllerRef.current === controller) {
        setLoading(false);
      }
    }
  }, [path, skip]);

  useEffect(() => {
    reload();
    return () => {
      controllerRef.current?.abort();
    };
  }, [reload]);

  return { data, setData, loading, error, reload };
}
