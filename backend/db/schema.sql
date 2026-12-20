-- Archon schema for plain Postgres (Neon or any Postgres 14+).
-- Safe to run more than once: every statement is IF NOT EXISTS.
-- The backend runs this file on startup, so a fresh database needs no manual step.
--
-- Access control: only the backend connects, with the DATABASE_URL role.
-- Every query is scoped by user_id in application code (Clerk issues the users).

CREATE TABLE IF NOT EXISTS missions (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      text NOT NULL,
    title        text NOT NULL,
    description  text DEFAULT '',
    idea         text DEFAULT '',
    ai_blueprint text DEFAULT '',
    tech_stack   text[] DEFAULT '{}',
    status       text DEFAULT 'draft',
    meta         jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS missions_user_created_idx ON missions (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS units (
    id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      text NOT NULL,
    project_id   uuid REFERENCES missions(id) ON DELETE CASCADE,
    title        text NOT NULL,
    description  text DEFAULT '',
    status       text DEFAULT 'todo',
    priority     text DEFAULT 'medium',
    story_points integer DEFAULT 3,
    sprint       integer DEFAULT 1,
    type         text DEFAULT 'feature',
    meta         jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS units_user_project_idx ON units (user_id, project_id);

CREATE TABLE IF NOT EXISTS vault_docs (
    id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     text NOT NULL,
    project_id  uuid REFERENCES missions(id) ON DELETE CASCADE,
    title       text NOT NULL,
    content     text NOT NULL,
    source_type text DEFAULT 'text',
    word_count  integer NOT NULL DEFAULT 0,
    created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS vault_docs_user_created_idx ON vault_docs (user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS activity (
    id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    text NOT NULL,
    type       text NOT NULL,
    query      text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS activity_user_created_idx ON activity (user_id, created_at DESC);

-- Community Hub. The starter posts, blueprints and groups stay in code;
-- these tables hold what people add, so it survives deploys and restarts.
CREATE TABLE IF NOT EXISTS community_posts (
    id         text PRIMARY KEY,
    author_id  text NOT NULL,
    title      text NOT NULL,
    summary    text NOT NULL,
    body       text NOT NULL,
    category   text NOT NULL,
    guild      text NOT NULL,
    tags       text[] NOT NULL DEFAULT '{}',
    cover      text NOT NULL,
    author     jsonb NOT NULL DEFAULT '{}'::jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS community_comments (
    id         text PRIMARY KEY,
    post_id    text NOT NULL,
    user_id    text NOT NULL,
    author     text NOT NULL,
    role       text NOT NULL,
    initials   text NOT NULL,
    text       text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS community_comments_post_idx ON community_comments (post_id, created_at);

-- One row per like, bookmark, star, group join or fork.
-- id is "<kind>:<target>:<user>" for toggles, so a double click can't add two rows.
CREATE TABLE IF NOT EXISTS community_reactions (
    id         text PRIMARY KEY,
    kind       text NOT NULL,
    target_id  text NOT NULL,
    user_id    text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS community_reactions_kind_idx ON community_reactions (kind, target_id);

CREATE TABLE IF NOT EXISTS community_blueprints (
    id            text PRIMARY KEY,
    author_id     text NOT NULL,
    title         text NOT NULL,
    category      text NOT NULL,
    cover         text NOT NULL,
    summary       text NOT NULL,
    intent        text NOT NULL,
    constraints   text NOT NULL DEFAULT '',
    stack         text[] NOT NULL DEFAULT '{}',
    autonomy      text NOT NULL DEFAULT 'supervised',
    budget_tokens bigint NOT NULL DEFAULT 1500000,
    waves         integer NOT NULL DEFAULT 3,
    units_count   integer NOT NULL DEFAULT 8,
    author        text NOT NULL,
    verified      boolean NOT NULL DEFAULT true,
    created_at    timestamptz NOT NULL DEFAULT now()
);
