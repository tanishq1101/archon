# Archon: open work

## Before production
- [ ] Create the Neon database, set `DATABASE_URL` on Vercel, import the old Supabase rows.
- [ ] Rotate the keys that were stored in plaintext in `backend/.env` during the GhostBoard era
      (Supabase service role, now unused, Clerk, OpenRouter). Code cannot do this.
- [ ] Set `VITE_CLERK_PUBLISHABLE_KEY` on the frontend deploy. Without it the UI falls back to demo mode,
      which a production backend correctly rejects.
- [ ] Confirm the Vercel project picks up `framework: vite` and serves `frontend/dist`.

## Next features, in order of value
- [ ] GitHub App: fetch PR diffs for a unit and post the review verdict as a check run.
- [ ] Run verify commands in a sandbox and attach the output as review evidence.
- [ ] Embedding retrieval for the vault (pgvector) once a workspace passes ~100 documents.
- [ ] Track actual token use per unit and compare with the estimate.
- [ ] Shared workspaces with roles.

## Done in the Archon rebuild
- [x] New purpose: spec → work graph → review gate for AI coding agents, replacing the blueprint generator.
- [x] Backend rewritten around missions, units, vault, review; cycle-safe dependency graph with waves and
      critical path; tenant isolation tests.
- [x] In-memory storage and mock model for local development and CI.
- [x] Frontend moved from CRA/craco to Vite 7 and React 19, new design system, animated 3D hero,
      graph and board views, review gate, vault with AGENTS.md compiler, command palette.
- [x] CI runs backend tests, frontend lint and build.
