import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mktemp(suffix='.db')}"
os.environ["SECRET_KEY"] = "test-secret-for-pytest-only"

from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "app": "AgriMart API"}


def test_register_then_login_json():
    r = client.post(
        "/auth/register",
        json={"name": "Test Customer", "email": "test@example.com", "password": "password123"},
    )
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["email"] == "test@example.com"
    assert data["role"] == "customer"  # register never creates an admin

    r = client.post(
        "/auth/login", json={"email": "test@example.com", "password": "password123"}
    )
    assert r.status_code == 200, r.text
    token = r.json()
    assert token["token_type"] == "bearer"
    assert token["role"] == "customer"
    assert token["access_token"]

    r = client.get("/auth/me", headers={"Authorization": f"Bearer {token['access_token']}"})
    assert r.status_code == 200
    assert r.json()["email"] == "test@example.com"


def test_register_with_full_name_as_frontend_sends():
    # Istiak's register page sends full_name, not name. Regression test:
    # the backend must accept it, otherwise register fails with 422.
    r = client.post(
        "/auth/register",
        json={
            "full_name": "Frontend User",
            "email": "frontend@example.com",
            "password": "password123",
        },
    )
    assert r.status_code == 201, r.text
    assert r.json()["name"] == "Frontend User"
    assert r.json()["role"] == "customer"


def test_register_duplicate_email_is_400():
    r = client.post(
        "/auth/register",
        json={"name": "Again", "email": "test@example.com", "password": "password123"},
    )
    assert r.status_code == 400


def test_login_wrong_password_is_401():
    r = client.post(
        "/auth/login", json={"email": "test@example.com", "password": "wrongpass123"}
    )
    assert r.status_code == 401


def test_me_without_token_is_401():
    r = client.get("/auth/me")
    assert r.status_code == 401


def test_register_with_phone_only_then_login():
    r = client.post(
        "/auth/register",
        json={"identifier": "01712345678", "password": "password123"},
    )
    assert r.status_code == 201, r.text
    data = r.json()
    assert data["phone"] == "01712345678"
    assert data["email"] is None
    assert data["name"] is None
    assert data["role"] == "customer"

    r = client.post(
        "/auth/login", json={"identifier": "01712345678", "password": "password123"}
    )
    assert r.status_code == 200, r.text
    assert r.json()["role"] == "customer"


def test_register_duplicate_phone_is_400():
    r = client.post(
        "/auth/register",
        json={"identifier": "01712345678", "password": "password123"},
    )
    assert r.status_code == 400


def test_register_invalid_phone_is_422():
    r = client.post(
        "/auth/register",
        json={"identifier": "0171234", "password": "password123"},
    )
    assert r.status_code == 422
