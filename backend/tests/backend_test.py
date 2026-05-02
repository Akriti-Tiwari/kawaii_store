"""Backend API tests for Kawaii Store."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://pastel-korean-shop.preview.emergentagent.com').rstrip('/')
API = f"{BASE_URL}/api"
ADMIN_EMAIL = "akriti.at98@gmail.com"
ADMIN_PASSWORD = "Kawaii@Store2025"


@pytest.fixture(scope="session")
def s():
    return requests.Session()


@pytest.fixture(scope="session")
def admin_token(s):
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "admin"
    return data["token"]


@pytest.fixture(scope="session")
def user_token(s):
    email = f"TEST_user_{uuid.uuid4().hex[:8]}@kawaii.com"
    r = s.post(f"{API}/auth/signup", json={"email": email, "password": "Test@1234", "name": "Test User"})
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["user"]["role"] == "user"
    return data["token"], email


def auth(t):
    return {"Authorization": f"Bearer {t}"}


# ---- Products ----
def test_list_products_returns_9(s):
    r = s.get(f"{API}/products")
    assert r.status_code == 200
    items = r.json()
    assert len(items) == 9, f"expected 9 products, got {len(items)}"


def test_filter_bags(s):
    r = s.get(f"{API}/products", params={"category": "Bags"})
    assert r.status_code == 200
    items = r.json()
    assert len(items) >= 1
    assert all(p["category"] == "Bags" for p in items)


def test_get_single_product(s):
    items = s.get(f"{API}/products").json()
    pid = items[0]["id"]
    r = s.get(f"{API}/products/{pid}")
    assert r.status_code == 200
    assert r.json()["id"] == pid


def test_get_product_404(s):
    r = s.get(f"{API}/products/nonexistent")
    assert r.status_code == 404


# ---- Auth ----
def test_admin_login_role(admin_token):
    assert admin_token


def test_signup_returns_jwt(user_token):
    t, _ = user_token
    assert t


def test_auth_me(s, user_token):
    t, email = user_token
    r = s.get(f"{API}/auth/me", headers=auth(t))
    assert r.status_code == 200
    assert r.json()["email"] == email


def test_auth_me_unauth(s):
    r = s.get(f"{API}/auth/me")
    assert r.status_code == 401


def test_forgot_and_reset(s):
    # use admin email so we get dev_token
    r = s.post(f"{API}/auth/forgot", json={"email": ADMIN_EMAIL})
    assert r.status_code == 200
    tok = r.json().get("dev_token")
    assert tok
    # reset to same password to keep admin login working
    r2 = s.post(f"{API}/auth/reset", json={"token": tok, "new_password": ADMIN_PASSWORD})
    assert r2.status_code == 200


# ---- Favourites ----
def test_favourites_flow(s, user_token):
    t, _ = user_token
    pid = s.get(f"{API}/products").json()[0]["id"]
    r = s.post(f"{API}/favourites/{pid}", headers=auth(t))
    assert r.status_code == 200
    r = s.get(f"{API}/favourites", headers=auth(t))
    assert r.status_code == 200
    assert pid in r.json()["product_ids"]
    r = s.delete(f"{API}/favourites/{pid}", headers=auth(t))
    assert r.status_code == 200
    r = s.get(f"{API}/favourites", headers=auth(t))
    assert pid not in r.json()["product_ids"]


# ---- Orders ----
@pytest.fixture(scope="session")
def created_order(s, user_token):
    t, _ = user_token
    products = s.get(f"{API}/products").json()
    payload = {
        "items": [{"product_id": products[0]["id"], "quantity": 2}],
        "address": {"name": "Test", "phone": "9876543210", "address": "1 Test St",
                    "city": "Mumbai", "state": "MH", "pincode": "400001"},
    }
    r = s.post(f"{API}/orders/create", json=payload, headers=auth(t))
    assert r.status_code == 200, r.text
    data = r.json()
    assert data["razorpay"]["enabled"] is False
    return t, data["order"]["id"]


def test_order_create(created_order):
    _, oid = created_order
    assert oid


def test_order_verify_mock(s, created_order):
    t, oid = created_order
    r = s.post(f"{API}/orders/verify", json={"order_id": oid, "mock": True}, headers=auth(t))
    assert r.status_code == 200
    assert r.json()["mocked"] is True
    # verify status
    r2 = s.get(f"{API}/orders/track/{oid}")
    assert r2.status_code == 200
    assert r2.json()["status"] == "Confirmed"


def test_my_orders(s, user_token, created_order):
    t, _ = user_token
    r = s.get(f"{API}/orders", headers=auth(t))
    assert r.status_code == 200
    assert len(r.json()) >= 1


def test_track_public(s, created_order):
    _, oid = created_order
    r = s.get(f"{API}/orders/track/{oid}")
    assert r.status_code == 200
    body = r.json()
    assert body["id"] == oid
    assert "history" in body


# ---- Admin ----
def test_admin_stats(s, admin_token):
    r = s.get(f"{API}/admin/stats", headers=auth(admin_token))
    assert r.status_code == 200
    d = r.json()
    assert d["total_products"] >= 9


def test_admin_update_order_status(s, admin_token, created_order):
    _, oid = created_order
    r = s.put(f"{API}/admin/orders/{oid}/status", json={"status": "Shipped"}, headers=auth(admin_token))
    assert r.status_code == 200
    assert r.json()["status"] == "Shipped"


def test_admin_only_protected(s, user_token):
    t, _ = user_token
    r = s.get(f"{API}/admin/stats", headers=auth(t))
    assert r.status_code == 403


def test_admin_product_crud(s, admin_token):
    payload = {"name": "TEST_Product", "category": "Bags", "description": "test", "price": 100,
               "stock": 5, "image": "https://example.com/x.jpg", "featured": False}
    r = s.post(f"{API}/products", json=payload, headers=auth(admin_token))
    assert r.status_code == 200, r.text
    pid = r.json()["id"]
    r = s.put(f"{API}/products/{pid}", json={"price": 200}, headers=auth(admin_token))
    assert r.status_code == 200
    assert r.json()["price"] == 200
    r = s.delete(f"{API}/products/{pid}", headers=auth(admin_token))
    assert r.status_code == 200
    r = s.get(f"{API}/products/{pid}")
    assert r.status_code == 404
