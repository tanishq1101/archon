"""Lexical retrieval over Context Vault documents.

BM25-style scoring with a title boost. No embeddings: vault sizes per user
are small (tens to hundreds of docs), the ranking is deterministic and
explainable, and it needs no extra infrastructure. Swap `rank` for a
pgvector query if vaults grow past a few thousand documents.
"""
import math
import re
from typing import List, Tuple

_WORD = re.compile(r"[a-z0-9_]+")
_STOP = {
    "the", "a", "an", "and", "or", "of", "to", "in", "on", "for", "is", "are", "be",
    "how", "what", "why", "do", "does", "we", "our", "it", "this", "that", "with", "as",
    "at", "by", "from", "should", "can", "i", "you", "use", "using",
}


def _stem(word: str) -> str:
    """Folds common endings so "isolate tenants" matches "tenant isolation"."""
    if len(word) > 4 and word.endswith("ies"):
        word = word[:-3] + "y"
    elif len(word) > 3 and word.endswith("s") and not word.endswith(("ss", "us", "is")):
        word = word[:-1]
    for suffix in ("ment", "ion", "ing", "ed", "e"):
        if word.endswith(suffix) and len(word) - len(suffix) >= 4:
            word = word[: -len(suffix)]
            if suffix in ("ing", "ed") and word[-1] == word[-2] and word[-1] not in "lsz":
                word = word[:-1]  # logg -> log
            break
    return word


def tokenize(text: str) -> List[str]:
    return [_stem(w) for w in _WORD.findall((text or "").lower()) if w not in _STOP and len(w) > 1]


def rank(query: str, docs: list, limit: int = 5) -> List[Tuple[float, dict]]:
    terms = set(tokenize(query))
    if not terms or not docs:
        return []
    tokenized = [(tokenize(d.get("content", "")), tokenize(d.get("title", ""))) for d in docs]
    n = len(docs)
    avg_len = sum(len(body) for body, _ in tokenized) / n or 1.0
    df = {t: sum(1 for body, title in tokenized if t in body or t in title) for t in terms}
    k1, b = 1.4, 0.75
    scored = []
    for doc, (body, title) in zip(docs, tokenized):
        score = 0.0
        length = len(body) or 1
        for t in terms:
            if not df[t]:
                continue
            idf = math.log(1 + (n - df[t] + 0.5) / (df[t] + 0.5))
            tf = body.count(t)
            score += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * length / avg_len))
            if t in title:
                score += idf * 1.5
        if score > 0:
            scored.append((round(score, 3), doc))
    scored.sort(key=lambda x: x[0], reverse=True)
    return scored[:limit]
