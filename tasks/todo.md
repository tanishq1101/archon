# Meridian: open work

## Before production
- [ ] Run `backend/migrations/002_archon_agents.sql` in Supabase (after `001_enable_rls.sql`).
- [ ] Rotate the keys that were stored in plaintext in `backend/.env` during the GhostBoard era
      (Supabase service role, Clerk, OpenRouter). Code cannot do this.
- [ ] Set `VITE_CLERK_PUBLISHABLE_KEY` on the frontend deploy. Without it the UI falls back to demo mode,
      which a production backend correctly rejects.
- [ ] Confirm the Vercel project picks up `framework: vite` and serves `frontend/dist`.

## Next features, in order of value
- [ ] GitHub App: fetch PR diffs for a unit and post the review verdict as a check run.
- [ ] Run verify commands in a sandbox and attach the output as review evidence.
- [ ] Embedding retrieval for the vault (pgvector) once a workspace passes ~100 documents.
- [ ] Track actual token use per unit and compare with the estimate.
- [ ] Shared workspaces with roles.

## Done in the Meridian 2.1 release
- [x] Rebranded full-stack control plane, brand crest, assets, API metadata, and documentation to Meridian.
- [x] Added persistent SQLite (WAL) local storage backend for missions, units, vault, and community tables.
- [x] Backend rewritten around missions, units, vault, review; cycle-safe dependency graph with waves and
      critical path; tenant isolation & SQLite persistence tests; HTTP security headers.
- [x] Frontend moved to Vite 7 and React 19 with bespoke Meridian loaders, optical Review Gate scanner,
      interactive LiveWalkthrough, rounded-bezier Work Graph, and hardened AbortController data hooks.
- [x] CI runs backend tests, frontend lint and production build.
