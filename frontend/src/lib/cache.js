import { api } from "@/lib/api";

/**
 * Last response per GET path, so going back to a page shows it at once while a
 * fresh copy loads. Lives in memory only and is emptied when the user changes.
 */
const store = new Map();
const pending = new Map();
let generation = 0;

export const peek = (path) => store.get(path)?.data;
export const remember = (path, data) => store.set(path, { data, at: Date.now() });

export function clearCache() {
  generation += 1;
  store.clear();
  pending.clear();
}

/** Resolves to data no older than maxAge ms, sharing a request already on its way. */
export function fetchCached(path, maxAge = 30_000) {
  const hit = store.get(path);
  if (hit && Date.now() - hit.at < maxAge) return Promise.resolve(hit.data);
  if (pending.has(path)) return pending.get(path);
  const started = generation;
  const request = api
    .get(path)
    .then(({ data }) => {
      if (started === generation) remember(path, data);
      return data;
    })
    .finally(() => {
      if (pending.get(path) === request) pending.delete(path);
    });
  pending.set(path, request);
  return request;
}

/** Warms the cache ahead of a click. A failure is left for the page to report. */
export const prefetch = (path) => fetchCached(path).catch(() => null);
