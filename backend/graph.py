"""Work-graph utilities.

A mission is decomposed into work units that depend on each other. Units
reference each other by a short stable key ("U1", "U2", ...) stored in
`meta.key`; dependencies are a list of keys in `meta.depends_on`.

The model proposes the graph, but nothing it returns is trusted as-is:
unknown and self references are dropped, cycles are broken, and execution
waves are recomputed here from the dependency structure.
"""
from typing import Dict, List


def sanitize(units: List[dict]) -> List[dict]:
    """Normalise keys/deps in place and break cycles. Returns the same list."""
    keys = []
    for i, u in enumerate(units):
        meta = u.setdefault("meta", {}) or {}
        u["meta"] = meta
        key = str(meta.get("key") or f"U{i + 1}").strip()[:12] or f"U{i + 1}"
        if key in keys:
            key = f"U{i + 1}"
        meta["key"] = key
        keys.append(key)

    known = set(keys)
    for u in units:
        meta = u["meta"]
        deps = meta.get("depends_on") or []
        if not isinstance(deps, list):
            deps = [deps]
        clean = []
        for d in deps:
            d = str(d).strip()
            if d in known and d != meta["key"] and d not in clean:
                clean.append(d)
        meta["depends_on"] = clean

    # Kahn's algorithm; whatever cannot be placed sits on a cycle. Drop the
    # edges of those nodes that point at other unplaced nodes, then repeat.
    placed: set = set()
    remaining = {u["meta"]["key"]: u for u in units}
    while remaining:
        progress = [k for k, u in remaining.items() if all(d in placed for d in u["meta"]["depends_on"])]
        if not progress:
            # Break the cycle at the first remaining node (deterministic).
            k, u = next(iter(remaining.items()))
            u["meta"]["depends_on"] = [d for d in u["meta"]["depends_on"] if d in placed]
            continue
        for k in progress:
            placed.add(k)
            remaining.pop(k)
    return units


def compute_waves(units: List[dict]) -> Dict[str, int]:
    """Wave = 1 + max(wave of dependencies). Units in one wave can run in parallel."""
    by_key = {u["meta"]["key"]: u for u in units}
    waves: Dict[str, int] = {}

    def wave(key: str, trail=()) -> int:
        if key in waves:
            return waves[key]
        if key in trail:  # defensive: sanitize() should have removed cycles
            return 1
        deps = by_key[key]["meta"].get("depends_on", [])
        w = 1 + max((wave(d, trail + (key,)) for d in deps if d in by_key), default=0)
        waves[key] = w
        return w

    for k in by_key:
        wave(k)
    return waves


def critical_path(units: List[dict]) -> List[str]:
    """Longest chain by summed complexity (story_points). Returns unit keys."""
    by_key = {u["meta"]["key"]: u for u in units if u.get("meta", {}).get("key")}
    best: Dict[str, tuple] = {}

    def longest(key: str, trail=()):
        if key in best:
            return best[key]
        if key in trail:
            return (0, [])
        u = by_key[key]
        weight = int(u.get("story_points") or 1)
        options = [longest(d, trail + (key,)) for d in u["meta"].get("depends_on", []) if d in by_key]
        prev = max(options, key=lambda o: o[0], default=(0, []))
        best[key] = (prev[0] + weight, prev[1] + [key])
        return best[key]

    paths = [longest(k) for k in by_key]
    return max(paths, key=lambda p: p[0], default=(0, []))[1]


def annotate_states(units: List[dict]) -> List[dict]:
    """Adds `blocked_by` (unfinished dependency keys) and `ready` to each unit."""
    status_by_key = {u.get("meta", {}).get("key"): u.get("status") for u in units}
    for u in units:
        deps = (u.get("meta") or {}).get("depends_on", [])
        blocked_by = [d for d in deps if status_by_key.get(d) != "done"]
        u["blocked_by"] = blocked_by
        u["ready"] = u.get("status") == "todo" and not blocked_by
    return units


def creates_cycle(units: List[dict], key: str, new_deps: List[str]) -> bool:
    """True if giving unit `key` the dependencies `new_deps` would close a loop."""
    deps = {u["meta"]["key"]: list(u["meta"].get("depends_on") or []) for u in units if u.get("meta", {}).get("key")}
    deps[key] = list(new_deps)
    stack, seen = list(new_deps), set()
    while stack:
        cur = stack.pop()
        if cur == key:
            return True
        if cur in seen:
            continue
        seen.add(cur)
        stack.extend(deps.get(cur, []))
    return False


def _paths_overlap(a: str, b: str) -> bool:
    """Heuristic glob overlap check for file ownership boundaries."""
    na = a.strip().lstrip("./").rstrip("/*")
    nb = b.strip().lstrip("./").rstrip("/*")
    if not na or not nb:
        return False
    return na == nb or na.startswith(nb + "/") or nb.startswith(na + "/")


def separate_collisions(units: List[dict]) -> List[dict]:
    """Make later units wait for earlier ones that touch the same files.

    Units in one wave have no path between them, so adding an edge there can
    never close a loop. A bare top-level folder ("src/**") would serialise the
    whole plan, so those overlaps are left for `file_collisions` to report.
    """
    by_key = {u["meta"]["key"]: u for u in units}
    for _ in range(len(units)):
        waves = compute_waves(units)
        for u in units:
            u["sprint"] = waves[u["meta"]["key"]]
        clash = next((c for c in file_collisions(units) if c["narrow"]), None)
        if not clash:
            break
        first, second = clash["units"]
        by_key[second]["meta"]["depends_on"].append(first)
    return units


def _is_narrow(path: str) -> bool:
    return "/" in path.strip().lstrip("./").rstrip("/*") or "." in path.rsplit("/", 1)[-1]


def file_collisions(units: List[dict]) -> List[dict]:
    """Return pairs of units in the same parallel wave claiming overlapping file scopes."""
    by_wave: Dict[int, List[dict]] = {}
    for u in units:
        if u.get("status") == "done":
            continue
        by_wave.setdefault(int(u.get("sprint") or 1), []).append(u)

    collisions: List[dict] = []
    for wave, group in sorted(by_wave.items()):
        for i in range(len(group)):
            ua = group[i]
            fa = (ua.get("meta") or {}).get("files") or []
            ka = (ua.get("meta") or {}).get("key", "")
            for j in range(i + 1, len(group)):
                ub = group[j]
                fb = (ub.get("meta") or {}).get("files") or []
                kb = (ub.get("meta") or {}).get("key", "")
                pairs = [(p, q) for p in fa for q in fb if _paths_overlap(p, q)]
                if pairs:
                    collisions.append({
                        "wave": wave,
                        "units": [ka, kb],
                        "paths": sorted({p for p, _ in pairs})[:4],
                        "narrow": any(_is_narrow(p) and _is_narrow(q) for p, q in pairs),
                    })
    return collisions

