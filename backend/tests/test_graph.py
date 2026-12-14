from backend import graph


def unit(key, deps=(), points=3, status="todo"):
    return {"story_points": points, "status": status, "meta": {"key": key, "depends_on": list(deps)}}


def test_waves_follow_dependencies():
    units = graph.sanitize([unit("U1"), unit("U2", ["U1"]), unit("U3", ["U1"]), unit("U4", ["U2", "U3"])])
    assert graph.compute_waves(units) == {"U1": 1, "U2": 2, "U3": 2, "U4": 3}


def test_unknown_and_self_dependencies_are_dropped():
    units = graph.sanitize([unit("U1", ["U1", "U9"]), unit("U2", ["U1", "U1"])])
    assert units[0]["meta"]["depends_on"] == []
    assert units[1]["meta"]["depends_on"] == ["U1"]


def test_cycles_are_broken():
    units = graph.sanitize([unit("A", ["C"]), unit("B", ["A"]), unit("C", ["B"])])
    waves = graph.compute_waves(units)
    assert sorted(waves.values()) == [1, 2, 3]


def test_duplicate_or_missing_keys_get_fresh_keys():
    units = graph.sanitize([{"meta": {"key": "X"}}, {"meta": {"key": "X"}}, {"meta": {}}])
    assert [u["meta"]["key"] for u in units] == ["X", "U2", "U3"]


def test_critical_path_uses_complexity():
    units = graph.sanitize([unit("U1", points=1), unit("U2", points=8), unit("U3", ["U1"], points=2), unit("U4", ["U2"], points=1)])
    assert graph.critical_path(units) == ["U2", "U4"]


def test_ready_and_blocked_states():
    units = graph.annotate_states([unit("U1", status="done"), unit("U2", ["U1"]), unit("U3", ["U2"])])
    assert units[1]["ready"] and not units[1]["blocked_by"]
    assert not units[2]["ready"] and units[2]["blocked_by"] == ["U2"]


def test_creates_cycle():
    units = graph.sanitize([unit("U1"), unit("U2", ["U1"]), unit("U3", ["U2"])])
    assert graph.creates_cycle(units, "U1", ["U3"])
    assert not graph.creates_cycle(units, "U3", ["U1"])
