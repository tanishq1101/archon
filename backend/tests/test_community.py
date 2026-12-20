from backend.tests.conftest import USER_A


def test_community_overview_public(client):
    resp = client.get("/api/community/overview")
    assert resp.status_code == 200
    data = resp.json()
    assert data["metrics"]["active_guilds"] >= 6
    assert len(data["featured_posts"]) >= 3
    assert len(data["featured_blueprints"]) >= 4


def test_community_posts_and_interactions(client):
    r = client.get("/api/community/posts", headers=USER_A)
    assert r.status_code == 200
    posts = r.json()
    assert len(posts) >= 4

    created = client.post(
        "/api/community/posts",
        json={
            "title": "Deterministic Rollback Gates in Multi-Region Deploys",
            "summary": "How we pair canary metrics with Archon verification scripts.",
            "body": "Full write-up of our wave-based deployment invariants and rollback hooks.",
            "category": "Architecture",
            "tags": ["Canary", "Deployment"],
            "cover": "/images/hero-atrium.jpg",
        },
        headers=USER_A,
    )
    assert created.status_code == 201
    post_id = created.json()["id"]

    liked = client.post(f"/api/community/posts/{post_id}/like", headers=USER_A)
    assert liked.status_code == 200
    assert liked.json()["liked"] is False

    commented = client.post(
        f"/api/community/posts/{post_id}/comments",
        json={"text": "Clean pattern for region-by-region rollouts."},
        headers=USER_A,
    )
    assert commented.status_code == 201
    assert len(commented.json()["comments"]) == 1


def test_blueprints_and_guilds(client):
    bps = client.get("/api/community/blueprints", headers=USER_A).json()
    assert len(bps) >= 6
    bp_id = bps[0]["id"]

    starred = client.post(f"/api/community/blueprints/{bp_id}/star", headers=USER_A)
    assert starred.status_code == 200
    assert starred.json()["starred"] is True

    forked = client.post(f"/api/community/blueprints/{bp_id}/fork", headers=USER_A)
    assert forked.status_code == 200
    assert "mission_draft" in forked.json()

    guilds = client.get("/api/community/guilds", headers=USER_A).json()["guilds"]
    gid = guilds[0]["id"]
    joined = client.post(f"/api/community/guilds/{gid}/toggle", headers=USER_A)
    assert joined.status_code == 200
    assert joined.json()["joined"] is True

    gdetail = client.get(f"/api/community/guilds/{gid}", headers=USER_A)
    assert gdetail.status_code == 200
    assert gdetail.json()["guild"]["id"] == gid

    pub = client.post(
        "/api/community/blueprints",
        json={
            "title": "Realtime Fraud Scoring Mesh",
            "category": "Financial Systems",
            "summary": "Low-latency streaming fraud scoring pipeline with review gate invariants.",
            "intent": "Build a streaming fraud scoring service with sub-50ms p99 latency and audit logs.",
            "stack": ["Go", "PostgreSQL", "Redis"],
        },
        headers=USER_A,
    )
    assert pub.status_code == 201
    assert pub.json()["title"] == "Realtime Fraud Scoring Mesh"


def test_post_edit_delete_trending_tags_and_unique_covers(client):
    overview = client.get("/api/community/overview").json()
    assert len(overview.get("trending_tags", [])) >= 4

    # Verify seeded posts, blueprints, guilds, and fellows have zero duplicate cover images
    posts = client.get("/api/community/posts", headers=USER_A).json()
    blueprints = client.get("/api/community/blueprints", headers=USER_A).json()
    gdata = client.get("/api/community/guilds", headers=USER_A).json()
    seeded_covers = (
        [p["cover"] for p in posts if p["id"].startswith("post-0")]
        + [b["cover"] for b in blueprints if b["id"].startswith("bp-0")]
        + [g["cover"] for g in gdata["guilds"]]
        + [f["cover"] for f in gdata["fellows"]]
    )
    assert len(seeded_covers) == len(set(seeded_covers)), f"Duplicate seeded covers found: {seeded_covers}"

    created = client.post(
        "/api/community/posts",
        json={
            "title": "Initial Agent Caching Benchmarks",
            "summary": "Measuring prompt cache hit rates across 20 mission runs.",
            "body": "Original benchmark notes and timing tables.",
            "category": "Benchmarks",
            "tags": ["Caching", "Benchmarks"],
            "cover": "/images/eng-server-racks.jpg",
        },
        headers=USER_A,
    ).json()

    edited = client.put(
        f"/api/community/posts/{created['id']}",
        json={"title": "Updated Agent Caching Benchmarks", "tags": ["Caching", "Tokens"]},
        headers=USER_A,
    )
    assert edited.status_code == 200
    assert edited.json()["title"] == "Updated Agent Caching Benchmarks"
    assert edited.json()["tags"] == ["Caching", "Tokens"]

    deleted = client.delete(f"/api/community/posts/{created['id']}", headers=USER_A)
    assert deleted.status_code == 200



def test_community_activity_is_stored_in_the_database(client):
    """Posts, comments and likes go through the database tables, not module-level lists,
    so they survive deploys and are shared by every server instance."""
    import asyncio

    from backend.database import db

    created = client.post(
        "/api/community/posts",
        json={
            "title": "Stored Post Check",
            "summary": "This post should land in the community_posts table.",
            "body": "Body text long enough to pass validation.",
            "tags": ["Storage"],
        },
        headers=USER_A,
    ).json()
    client.post(f"/api/community/posts/{created['id']}/comments", json={"text": "Stored comment"}, headers=USER_A)

    post = asyncio.run(db.posts.find_one({"id": created["id"]}))
    assert post is not None and post["title"] == "Stored Post Check"
    assert asyncio.run(db.comments.count({"post_id": created["id"]})) == 1
    assert asyncio.run(db.reactions.count({"kind": "like", "target_id": created["id"]})) == 1

    listed = client.get("/api/community/posts", headers=USER_A).json()
    mine = next(p for p in listed if p["id"] == created["id"])
    assert mine["likes"] == 1 and mine["liked"] is True and len(mine["comments"]) == 1

    client.delete(f"/api/community/posts/{created['id']}", headers=USER_A)
    assert asyncio.run(db.posts.find_one({"id": created["id"]})) is None
    assert asyncio.run(db.comments.count({"post_id": created["id"]})) == 0
