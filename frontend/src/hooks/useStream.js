import { useCallback, useEffect, useRef, useState } from "react";
import { API_BASE } from "@/lib/env";
import { getToken } from "@/lib/api";

/**
 * POSTs to a streaming endpoint and accumulates OpenAI-style SSE deltas.
 * Non-delta JSON events (e.g. {"sources": [...]}) are passed to `onMeta`.
 * `run` resolves to { text, status, error }: "done" only if the stream reached
 * its end, "stopped" after stop(), reset() or leaving the page, else "failed".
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
    let finished = false;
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
          if (data === "[DONE]") {
            // Keep reading: the server saves the result before it closes the stream.
            finished = true;
            continue;
          }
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
            if (abortRef.current === controller) setOutput(text);
          } else if (!parsed.choices && onMeta) {
            onMeta(parsed);
          }
        }
      }
      if (!finished) throw new Error("The connection closed before the answer was complete. Try again.");
      return { text, status: "done", error: null };
    } catch (err) {
      if (controller.signal.aborted) return { text, status: "stopped", error: null };
      const message = err instanceof TypeError ? "Couldn't reach the server. Check your connection and try again." : err.message;
      setError(message);
      return { text, status: "failed", error: message };
    } finally {
      if (abortRef.current === controller) setStreaming(false);
    }
  }, []);

  const stop = useCallback(() => abortRef.current?.abort(), []);
  const reset = useCallback(() => {
    abortRef.current?.abort();
    setOutput("");
    setError(null);
  }, []);

  return { output, streaming, error, run, stop, reset, setOutput };
}
