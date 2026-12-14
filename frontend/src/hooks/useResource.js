import { useCallback, useEffect, useState } from "react";
import { api, errorMessage } from "@/lib/api";

/** GET a resource, expose loading/error, and a reload function. */
export function useResource(path, { initial = null, skip = false } = {}) {
  const [data, setData] = useState(initial);
  const [loading, setLoading] = useState(!skip);
  const [error, setError] = useState(null);

  const reload = useCallback(async () => {
    if (skip || !path) return;
    setLoading(true);
    try {
      const res = await api.get(path);
      setData(res.data);
      setError(null);
      return res.data;
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [path, skip]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}
