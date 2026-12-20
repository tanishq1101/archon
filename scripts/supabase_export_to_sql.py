"""Turn a JSON export of the old Supabase tables into INSERT statements for the new database.

The export is one JSON object keyed by old table name, each holding a list of rows:
    {"ghostboard_projects": [...], "ghostboard_tasks": [...],
     "ghostboard_memory_docs": [...], "ghostboard_ai_queries": [...]}

Usage:
    python scripts/supabase_export_to_sql.py export.json > import.sql
    python scripts/supabase_export_to_sql.py export.json --skip-user test_clerk_user_123 > import.sql

Then run import.sql in Neon's SQL editor (or psql). Rows that already exist are skipped,
so running it twice is safe. Uses only the standard library.
"""
import argparse
import json
import sys

# old table -> (new table, columns to copy)
TABLES = [
    ("ghostboard_projects", "missions",
     ["id", "user_id", "title", "description", "idea", "ai_blueprint", "tech_stack", "status", "meta", "created_at"]),
    ("ghostboard_tasks", "units",
     ["id", "user_id", "project_id", "title", "description", "status", "priority", "story_points", "sprint",
      "type", "meta", "created_at"]),
    ("ghostboard_memory_docs", "vault_docs",
     ["id", "user_id", "project_id", "title", "content", "source_type", "word_count", "created_at"]),
    ("ghostboard_ai_queries", "activity",
     ["id", "user_id", "type", "query", "created_at"]),
]
JSON_COLS = {"meta"}
ARRAY_COLS = {"tech_stack"}


def lit(value, col):
    if value is None:
        return "'{}'::jsonb" if col in JSON_COLS else "NULL"
    if col in JSON_COLS:
        return "'" + json.dumps(value).replace("'", "''") + "'::jsonb"
    if col in ARRAY_COLS:
        items = ", ".join("'" + str(v).replace("'", "''") + "'" for v in value)
        return f"ARRAY[{items}]::text[]"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    return "'" + str(value).replace("'", "''") + "'"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("export")
    ap.add_argument("--skip-user", action="append", default=[], help="user_id to leave out (repeatable)")
    args = ap.parse_args()

    with open(args.export, encoding="utf-8") as f:
        data = json.load(f)

    out = ["BEGIN;"]
    for old, new, cols in TABLES:
        rows = [r for r in data.get(old, []) if r.get("user_id") not in args.skip_user]
        out.append(f"-- {old} -> {new}: {len(rows)} rows")
        for r in rows:
            values = ", ".join(lit(r.get(c), c) for c in cols)
            out.append(f"INSERT INTO {new} ({', '.join(cols)}) VALUES ({values}) ON CONFLICT (id) DO NOTHING;")
    out.append("COMMIT;")
    sys.stdout.write("\n".join(out) + "\n")


if __name__ == "__main__":
    main()
