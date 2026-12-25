-- Community posts, blueprints and groups, one JSON document per row.
-- Before this, they lived in server memory and vanished on every restart.
-- Safe to run twice.

CREATE TABLE IF NOT EXISTS public.meridian_community_posts (
    id text PRIMARY KEY,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.meridian_community_blueprints (
    id text PRIMARY KEY,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS public.meridian_community_guilds (
    id text PRIMARY KEY,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);

-- Only the backend (service-role key) may touch these. No policies on purpose.
ALTER TABLE public.meridian_community_posts      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meridian_community_blueprints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.meridian_community_guilds     ENABLE ROW LEVEL SECURITY;
