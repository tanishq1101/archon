-- Archon 2.0: mission control for AI coding agents.
--
-- The product pivot keeps the original tables so existing data survives:
--   ghostboard_projects   -> missions   (ai_blueprint holds the compiled spec)
--   ghostboard_tasks      -> work units (sprint = execution wave, priority = risk)
--   ghostboard_memory_docs-> Context Vault documents
--   ghostboard_ai_queries -> activity log
--
-- This migration only ADDS columns, so it is safe to run on live data and
-- safe to run twice. Until it runs, the API still works but cannot persist
-- unit dependencies, verify commands, agent routing or mission settings.

ALTER TABLE public.ghostboard_projects
    ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.ghostboard_tasks
    ADD COLUMN IF NOT EXISTS meta jsonb NOT NULL DEFAULT '{}'::jsonb;

-- Hot paths: every query is scoped by user, unit lists by mission.
CREATE INDEX IF NOT EXISTS ghostboard_projects_user_created_idx
    ON public.ghostboard_projects (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ghostboard_tasks_user_project_idx
    ON public.ghostboard_tasks (user_id, project_id);
CREATE INDEX IF NOT EXISTS ghostboard_memory_docs_user_idx
    ON public.ghostboard_memory_docs (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ghostboard_ai_queries_user_created_idx
    ON public.ghostboard_ai_queries (user_id, created_at DESC);
