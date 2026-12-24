import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/env";
import { getToken } from "@/lib/api";

/**
 * POSTs to a streaming endpoint and accumulates OpenAI-style SSE deltas.
 * Non-delta JSON events (e.g. {"sources": [...]}) are passed to `onMeta`.
 * Automatically aborts active streams on unmount.
 */
export function useStream() {
  const [output, setOutput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState(null);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(async (endpoint, payload, { onMeta } = {}) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setOutput("");
    setError(null);
    setStreaming(true);
    let text = "";
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE}${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || body.detail || `Request failed (${res.status})`);
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith("data: ")) continue;
          const data = line.slice(6);
          if (data === "[DONE]") continue;
          let parsed;
          try {
            parsed = JSON.parse(data);
          } catch {
            continue;
          }
          if (parsed.error) throw new Error(parsed.error.message || "The model returned an error.");
          const delta = parsed.choices?.[0]?.delta?.content;
          if (delta) {
            text += delta;
            setOutput(text);
          } else if (!parsed.choices && onMeta) {
            onMeta(parsed);
          }
        }
      }
      return text;
    } catch (err) {
      if (err.name !== "AbortError") setError(err.message);
      return text;
    } finally {
      if (abortRef.current === controller) setStreaming(false);
    }
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const reset = useCallback(() => {
    setOutput("");
    setError(null);
  }, []);

  return { output, streaming, error, run, stop, reset, setOutput };
}
