import base64

from .conftest import auth, register


def test_register_login_and_validation(client):
    r = register(client)
    assert r.status_code == 201
    assert register(client).status_code == 409                        # duplicate email
    assert register(client, email="b@test.app", password="short1").status_code == 422   # < 8 chars
    assert register(client, email="c@test.app", password="nodigitshere").status_code == 422  # no number

    ok = client.post("/api/auth/login", json={"email": "alex@test.app", "password": "Passw0rd1"})
    assert ok.status_code == 200 and "access_token" in ok.json()
    bad = client.post("/api/auth/login", json={"email": "alex@test.app", "password": "wrong"})
    assert bad.status_code == 401


def test_notes_crud_search_and_isolation(client):
    t1 = register(client, email="u1@test.app").json()["access_token"]
    t2 = register(client, email="u2@test.app").json()["access_token"]

    n = client.post("/api/notes", json={"title": "Q4 roadmap", "description": "billing revamp"}, headers=auth(t1))
    assert n.status_code == 201
    nid = n.json()["id"]
    client.post("/api/notes", json={"title": "Groceries", "description": "oat milk"}, headers=auth(t1))

    assert client.get("/api/notes", headers=auth(t1)).json()["total"] == 2
    assert client.get("/api/notes?search=billing", headers=auth(t1)).json()["total"] == 1
    assert client.get("/api/notes?search=budget report", headers=auth(t1)).json()["total"] == 0
    assert client.get("/api/notes/stats", headers=auth(t1)).json()["total"] == 2

    # another user cannot see / edit / delete it
    assert client.get(f"/api/notes/{nid}", headers=auth(t2)).status_code == 404
    assert client.put(f"/api/notes/{nid}", json={"title": "x"}, headers=auth(t2)).status_code == 404
    assert client.delete(f"/api/notes/{nid}", headers=auth(t2)).status_code == 404

    assert client.put(f"/api/notes/{nid}", json={"title": "Edited"}, headers=auth(t1)).json()["title"] == "Edited"
    assert client.post("/api/notes", json={"title": "  "}, headers=auth(t1)).status_code == 422
    assert client.post("/api/notes", json={"title": "t", "description": "x" * 1001}, headers=auth(t1)).status_code == 422
    assert client.delete(f"/api/notes/{nid}", headers=auth(t1)).status_code == 204


def test_change_password(client):
    t = register(client, email="pw@test.app").json()["access_token"]
    body = {"current_password": "wrong", "new_password": "NewPass123", "confirm_new_password": "NewPass123"}
    assert client.post("/api/account/password", json=body, headers=auth(t)).status_code == 400
    body["current_password"] = "Passw0rd1"
    assert client.post("/api/account/password", json=body, headers=auth(t)).status_code == 200
    assert client.post("/api/auth/login", json={"email": "pw@test.app", "password": "NewPass123"}).status_code == 200


def test_admin_access_block_and_delete(client):
    user = register(client, email="victim@test.app").json()
    ut, uid = user["access_token"], user["user"]["id"]
    client.post("/api/notes", json={"title": "mine"}, headers=auth(ut))

    # normal users are not allowed in
    assert client.get("/api/admin/stats", headers=auth(ut)).status_code == 403

    at = client.post("/api/auth/login", json={"email": "admin@test.app", "password": "Admin1234"}).json()["access_token"]
    assert client.get("/api/admin/stats", headers=auth(at)).json()["total_users"] >= 2
    assert client.get("/api/admin/users?search=victim", headers=auth(at)).json()["total"] == 1
    assert client.get("/api/admin/notes?search=mine", headers=auth(at)).json()["total"] == 1

    # block -> user can no longer log in or use their old token
    assert client.patch(f"/api/admin/users/{uid}/status", json={"is_active": False}, headers=auth(at)).status_code == 200
    assert client.post("/api/auth/login", json={"email": "victim@test.app", "password": "Passw0rd1"}).status_code == 403
    assert client.get("/api/notes", headers=auth(ut)).status_code == 403

    # delete user -> notes are removed too
    assert client.delete(f"/api/admin/users/{uid}", headers=auth(at)).status_code == 204
    assert client.get("/api/admin/notes?search=mine", headers=auth(at)).json()["total"] == 0


PNG_1X1 = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
)


def test_avatar_is_stored_in_database_and_served(client):
    reg = register(client, email="avatar@test.app").json()
    token, uid = reg["access_token"], reg["user"]["id"]

    r = client.post("/api/account/avatar", files={"file": ("a.png", PNG_1X1, "image/png")}, headers=auth(token))
    assert r.status_code == 200
    assert r.json()["avatar_url"].startswith(f"/api/avatars/{uid}")

    got = client.get(f"/api/avatars/{uid}")
    assert got.status_code == 200 and got.content == PNG_1X1

    bad = client.post("/api/account/avatar", files={"file": ("a.txt", b"hello", "text/plain")}, headers=auth(token))
    assert bad.status_code == 400
