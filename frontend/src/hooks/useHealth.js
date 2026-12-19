import { useEffect, useState } from "react";
import { api } from "@/lib/api";

const INTERVAL_MS = 30_000;

/**
 * Polls /api/health so the console shows the real backend state instead of a
 * hardcoded "ready" label. Pauses while the tab is hidden and re-checks as
 * soon as it becomes visible or the browser comes back online.
 *
 * status: "checking" | "online" | "degraded" | "offline"
 */
export function useHealth() {
  const [state, setState] = useState({ status: "checking", info: null, checkedAt: null });

  useEffect(() => {
    let alive = true;
    let timer;

    const check = async () => {
      clearTimeout(timer);
      if (document.visibilityState === "hidden") return;
      try {
        const { data } = await api.get("/health", { timeout: 8000 });
        if (!alive) return;
        const degraded = data?.status !== "OK" || data?.db === "error";
        setState({ status: degraded ? "degraded" : "online", info: data, checkedAt: Date.now() });
      } catch (err) {
        if (!alive) return;
        // 503 with a body means the API answered but storage is failing.
        const body = err?.response?.data;
        if (err?.response?.status === 503 && body?.status) {
          setState({ status: "degraded", info: body, checkedAt: Date.now() });
        } else {
          setState((s) => ({ ...s, status: "offline", checkedAt: Date.now() }));
        }
      }
      if (alive) timer = setTimeout(check, INTERVAL_MS);
    };

    const onWake = () => document.visibilityState === "visible" && check();
    check();
    document.addEventListener("visibilitychange", onWake);
    window.addEventListener("online", check);
    return () => {
      alive = false;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onWake);
      window.removeEventListener("online", check);
    };
  }, []);

  return state;
}

export const HEALTH_LABEL = {
  checking: { text: "Connecting", dot: "bg-ink-4 animate-pulse" },
  online: { text: "Engine Ready", dot: "bg-go-light" },
  degraded: { text: "Degraded", dot: "bg-caution animate-pulse" },
  offline: { text: "API Offline", dot: "bg-stop animate-pulse" },
};
