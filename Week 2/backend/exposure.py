"""Replay report history in event order, then follow directed shipping lanes."""
from collections import defaultdict, deque

from .analysis import RULES


def adjacency(graph, reverse=False):
    neighbors = defaultdict(list)
    for lane in graph.edges:
        a, b = lane.source, lane.target
        neighbors[b if reverse else a].append(a if reverse else b)
    return neighbors


def reachable(neighbors, origin):
    distances = {origin: 0}
    queue = deque([origin])
    while queue:
        node = queue.popleft()
        for other in neighbors[node]:
            if other not in distances:
                distances[other] = distances[node] + 1
                queue.append(other)
    del distances[origin]
    return distances


def project(graph, reports):
    active = {}
    for report in sorted(reports, key=lambda r: (r["event_at"] or r["observed_at"] or r["processed_at"], r["processed_at"])):
        for match in report["matches"]:
            key = (match["node_id"], match["category"])
            if key[0] and match["state"] == "active":
                active[key] = (report, match)
            elif match["state"] == "resolved":
                active.pop(key, None)
    states = {n.id: {"status": "normal", "risk_score": 0.0, "events": [], "exposed_by": []}
              for n in graph.nodes}
    downstream = adjacency(graph)
    for (node, category), (report, match) in active.items():
        if node not in states:
            continue
        state = states[node]
        state["events"].append(report["id"])
        score = match.get("risk_score", report["risk_score"])
        if score >= state["risk_score"]:
            state.update(risk_score=score, status="disrupted" if score >= RULES["high"] else "moderate",
                         disruption_type=category, source_url=report["url"], event_at=report["event_at"],
                         processed_at=report["processed_at"])
        for other in reachable(downstream, node):
            states[other]["exposed_by"].append(node)
    for s in states.values():
        s["exposed_by"] = sorted(set(s["exposed_by"]))
        if s["exposed_by"] and not s["events"]:
            s["status"] = "exposed"
    return states, len({r["id"] for r, _ in active.values()})
