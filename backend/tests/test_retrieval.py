"""A natural question must find the record even when the word forms differ."""
import pytest

from backend.retrieval import rank

DOCS = [
    {"title": "ADR-004: Tenant Isolation & Postgres RLS", "content": "Every table needs a tenant_id column."},
    {"title": "API Error Envelope & Structured Logging", "content": "Return error, message and request id."},
    {"title": "Zero-Downtime Deployment & Rollback Runbook", "content": "Roll back by toggling the flag."},
    {"title": "Secret Hygiene & SQL Injection Prevention", "content": "Parameterize every query."},
]


@pytest.mark.parametrize("question, expected", [
    ("How do we isolate tenants?", "ADR-004"),
    ("Which queries are injected?", "Secret Hygiene"),
    ("how should we log an error", "API Error Envelope"),
    ("deploying safely", "Zero-Downtime"),
])
def test_question_finds_record_across_word_forms(question, expected):
    hits = rank(question, DOCS)
    assert hits, f"nothing found for {question!r}"
    assert hits[0][1]["title"].startswith(expected)


def test_unrelated_question_finds_nothing():
    assert rank("kubernetes ingress certificates", DOCS) == []
