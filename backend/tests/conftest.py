import os
import tempfile

# Must be set before the app is imported
_tmp = tempfile.mkdtemp()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp}/test.db"
os.environ["UPLOAD_DIR"] = f"{_tmp}/uploads"
os.environ["SECRET_KEY"] = "test-secret"
os.environ["ADMIN_EMAIL"] = "admin@test.app"
os.environ["ADMIN_PASSWORD"] = "Admin1234"

import pytest
from fastapi.testclient import TestClient

from app.main import app


@pytest.fixture(scope="session")
def client():
    with TestClient(app) as c:
        yield c


def register(client, name="Alex Morgan", email="alex@test.app", password="Passw0rd1"):
    r = client.post("/api/auth/register", json={
        "full_name": name, "email": email, "password": password, "confirm_password": password})
    return r


def auth(token):
    return {"Authorization": f"Bearer {token}"}
