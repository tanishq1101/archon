"""Autonomy policy: what a Review Gate verdict does to a unit.

Each mission picks an autonomy level. Before this module existed the level was
only a label; now it decides whether a PASS merges the unit or parks it for a
human, and a failing verdict always hands the unit back to its agent.

    supervised  PASS -> review (an engineer approves every merge)
    assisted    PASS -> done for low/medium risk, review for high/critical
    autonomous  PASS -> done, except critical-risk or critical-path units,
                which wait in review for a human
    any level   FAIL / NEEDS CHANGES -> in_progress (back to the agent)

The function is pure so the rules are easy to test and to explain in the UI.
"""
from typing import Optional, TypedDict


class Outcome(TypedDict):
    action: str          # "merged" | "awaiting_signoff" | "returned" | "unchanged"
    status: str          # the unit's status after the verdict
    reason: str


LOW_RISK = {"low", "medium"}


def decide(
    autonomy: str,
    verdict: str,
    risk: str,
    status: str,
    on_critical_path: bool = False,
) -> Outcome:
    autonomy = autonomy if autonomy in ("supervised", "assisted", "autonomous") else "supervised"
    risk = (risk or "medium").lower()

    if verdict != "PASS":
        if status == "in_progress":
            return {"action": "unchanged", "status": status,
                    "reason": f"{verdict}: the unit stays with its agent until the findings are fixed."}
        return {"action": "returned", "status": "in_progress",
                "reason": f"{verdict}: returned to the agent with the review findings."}

    if autonomy == "supervised":
        return _signoff(status, "Supervised policy: an engineer approves every merge.")

    if autonomy == "assisted":
        if risk in LOW_RISK:
            return {"action": "merged", "status": "done",
                    "reason": f"Assisted policy: {risk}-risk unit merged on PASS."}
        return _signoff(status, f"Assisted policy: {risk}-risk units need engineer sign-off.")

    # autonomous
    if risk == "critical":
        return _signoff(status, "Autonomous policy: critical-risk units still need a human.")
    if on_critical_path:
        return _signoff(status, "Autonomous policy: critical-path units need a human review.")
    return {"action": "merged", "status": "done", "reason": "Autonomous policy: merged on PASS."}


def _signoff(status: str, reason: str) -> Outcome:
    if status == "done":
        # Already verified by a human; a later PASS does not reopen it.
        return {"action": "unchanged", "status": "done", "reason": reason}
    return {"action": "awaiting_signoff", "status": "review", "reason": reason}


def verdict_from_text(text: str) -> Optional[str]:
    """Parse the first line of a review (`VERDICT: PASS` etc.)."""
    first = (text.splitlines() or [""])[0].upper()
    if "NEEDS CHANGES" in first:
        return "NEEDS CHANGES"
    if "FAIL" in first:
        return "FAIL"
    if "PASS" in first:
        return "PASS"
    return None
