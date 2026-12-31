import os
import tempfile

# Same pattern as test_auth.py: point the app at a throwaway SQLite
# file before importing anything from app. When the whole suite runs,
# test_auth.py is imported first and the engine is already bound to
# its temp file - these tests use unique emails/names, so sharing
# that DB is fine.
os.environ.setdefault("DATABASE_URL", f"sqlite:///{tempfile.mktemp(suffix='.db')}")
os.environ["SECRET_KEY"] = "test-secret-for-pytest-only"

from fastapi.testclient import TestClient

from app.database import Base, SessionLocal, engine
from app.main import app
from app.models import User
from app.security import hash_password

Base.metadata.create_all(bind=engine)
client = TestClient(app)


def _login(email, password):
    r = client.post("/auth/login", json={"email": email, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _auth(token):
    return {"Authorization": f"Bearer {token}"}


def _make_customer(email="shop-customer@example.com"):
    r = client.post(
        "/auth/register",
        json={"name": "Shop Customer", "email": email, "password": "password123"},
    )
    assert r.status_code == 201, r.text
    return _login(email, "password123")


def _make_seller(email="shop-seller@example.com"):
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email).first()
        if user is None:
            user = User(
                name="Shop Seller",
                email=email,
                hashed_password=hash_password("sellerpass123"),
                role="admin",
                is_active=True,
            )
            db.add(user)
            db.commit()
    finally:
        db.close()
    return _login(email, "sellerpass123")


def _make_product(admin_token, name="Test Rice 1kg", price=100, stock=10):
    r = client.post(
        "/products",
        json={
            "name": name,
            "category": "Grains",
            "price": price,
            "unit": "kg",
            "stock": stock,
        },
        headers=_auth(admin_token),
    )
    assert r.status_code == 201, r.text
    return r.json()


def test_register_customer_and_login():
    token = _make_customer("shop-customer1@example.com")
    r = client.get("/auth/me", headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["role"] == "customer"


def test_product_create_forbidden_for_customer():
    token = _make_customer("shop-customer2@example.com")
    r = client.post(
        "/products",
        json={"name": "Nope", "category": "Grains", "price": 10, "stock": 1},
        headers=_auth(token),
    )
    assert r.status_code == 403


def test_product_create_list_and_search():
    admin = _make_seller()
    product = _make_product(admin, name="Searchable Mango 1kg", price=250, stock=5)
    assert product["category"] == "Grains"
    assert product["unit"] == "kg"

    r = client.get("/products")
    assert r.status_code == 200
    assert any(p["id"] == product["id"] for p in r.json())

    r = client.get("/products", params={"search": "Searchable Mango"})
    assert r.status_code == 200
    assert [p["id"] for p in r.json()] == [product["id"]]

    r = client.get("/products", params={"category": "Fruits"})
    assert r.status_code == 200
    assert all(p["category"] == "Fruits" for p in r.json())

    r = client.get(f"/products/{product['id']}")
    assert r.status_code == 200
    assert r.json()["name"] == "Searchable Mango 1kg"

    # Invalid category is rejected.
    r = client.post(
        "/products",
        json={"name": "Bad", "category": "Nope", "price": 10, "stock": 1},
        headers=_auth(admin),
    )
    assert r.status_code == 422


def test_product_update_and_delete_admin():
    admin = _make_seller()
    product = _make_product(admin, name="Temp Lentil 1kg", price=90, stock=20)

    r = client.put(
        f"/products/{product['id']}",
        json={"price": 120, "stock": 15},
        headers=_auth(admin),
    )
    assert r.status_code == 200, r.text
    assert r.json()["price"] == 120
    assert r.json()["stock"] == 15

    r = client.delete(f"/products/{product['id']}", headers=_auth(admin))
    assert r.status_code == 204

    r = client.get(f"/products/{product['id']}")
    assert r.status_code == 404


def test_cart_flow():
    admin = _make_seller()
    customer = _make_customer("shop-customer3@example.com")
    product = _make_product(admin, name="Cart Rice 1kg", price=100, stock=5)

    # Over stock is rejected.
    r = client.post(
        "/cart/items",
        json={"product_id": product["id"], "quantity": 6},
        headers=_auth(customer),
    )
    assert r.status_code == 400

    # Missing product is 404.
    r = client.post(
        "/cart/items",
        json={"product_id": 999999, "quantity": 1},
        headers=_auth(customer),
    )
    assert r.status_code == 404

    # Add 2, then add 1 more -> quantity 3.
    r = client.post(
        "/cart/items",
        json={"product_id": product["id"], "quantity": 2},
        headers=_auth(customer),
    )
    assert r.status_code == 201, r.text
    item_id = r.json()["id"]
    assert r.json()["subtotal"] == 200

    r = client.post(
        "/cart/items",
        json={"product_id": product["id"], "quantity": 1},
        headers=_auth(customer),
    )
    assert r.status_code == 201
    assert r.json()["quantity"] == 3

    r = client.get("/cart", headers=_auth(customer))
    assert r.status_code == 200
    assert r.json()["total"] == 300
    assert len(r.json()["items"]) == 1

    # Change quantity to 1.
    r = client.put(
        f"/cart/items/{item_id}",
        json={"quantity": 1},
        headers=_auth(customer),
    )
    assert r.status_code == 200
    assert r.json()["quantity"] == 1

    # Quantity 0 removes the item.
    r = client.put(
        f"/cart/items/{item_id}",
        json={"quantity": 0},
        headers=_auth(customer),
    )
    assert r.status_code == 200
    assert r.json()["quantity"] == 0

    r = client.get("/cart", headers=_auth(customer))
    assert r.json()["total"] == 0
    assert r.json()["items"] == []


def test_order_flow():
    admin = _make_seller()
    customer = _make_customer("shop-customer4@example.com")
    other = _make_customer("shop-customer5@example.com")
    product = _make_product(admin, name="Order Rice 1kg", price=100, stock=10)

    r = client.post(
        "/cart/items",
        json={"product_id": product["id"], "quantity": 3},
        headers=_auth(customer),
    )
    assert r.status_code == 201

    r = client.post(
        "/orders",
        json={"customer_name": "Test Customer", "address": "Dhaka", "phone": "01700000000", "payment_method": "cod"},
        headers=_auth(customer),
    )
    assert r.status_code == 201, r.text
    order = r.json()
    assert order["status"] == "Pending"
    assert order["total"] == 300
    assert order["payment_method"] == "cod"
    assert len(order["items"]) == 1
    assert order["items"][0]["name"] == "Order Rice 1kg"
    assert order["items"][0]["subtotal"] == 300

    # Stock was decremented and the cart was cleared.
    r = client.get(f"/products/{product['id']}")
    assert r.json()["stock"] == 7
    r = client.get("/cart", headers=_auth(customer))
    assert r.json()["total"] == 0

    # Empty cart cannot place an order.
    r = client.post(
        "/orders",
        json={"customer_name": "Test Customer", "address": "Dhaka", "phone": "01700000000"},
        headers=_auth(customer),
    )
    assert r.status_code == 400

    # Own orders list, admin list, and access control.
    r = client.get("/orders/me", headers=_auth(customer))
    assert r.status_code == 200
    assert any(o["id"] == order["id"] for o in r.json())

    r = client.get("/orders", headers=_auth(admin))
    assert r.status_code == 200
    assert any(o["id"] == order["id"] for o in r.json())

    r = client.get("/orders", headers=_auth(customer))
    assert r.status_code == 403

    r = client.get(f"/orders/{order['id']}", headers=_auth(other))
    assert r.status_code == 403

    # Status change: customer cannot, admin can, invalid value rejected.
    r = client.patch(
        f"/orders/{order['id']}/status",
        json={"status": "Shipped"},
        headers=_auth(customer),
    )
    assert r.status_code == 403

    r = client.patch(
        f"/orders/{order['id']}/status",
        json={"status": "Flying"},
        headers=_auth(admin),
    )
    assert r.status_code == 422

    r = client.patch(
        f"/orders/{order['id']}/status",
        json={"status": "Shipped"},
        headers=_auth(admin),
    )
    assert r.status_code == 200, r.text
    assert r.json()["status"] == "Shipped"


def test_profile_update_and_change_password():
    token = _make_customer("shop-customer6@example.com")

    r = client.put(
        "/users/me",
        json={"name": "Renamed Customer", "phone": "01800000000", "address": "Uttara, Dhaka"},
        headers=_auth(token),
    )
    assert r.status_code == 200, r.text
    assert r.json()["name"] == "Renamed Customer"
    assert r.json()["address"] == "Uttara, Dhaka"

    r = client.get("/auth/me", headers=_auth(token))
    assert r.json()["phone"] == "01800000000"

    # Wrong current password is rejected.
    r = client.post(
        "/auth/change-password",
        json={"current_password": "wrongpass123", "new_password": "newpassword123"},
        headers=_auth(token),
    )
    assert r.status_code == 400

    # Too short new password is rejected.
    r = client.post(
        "/auth/change-password",
        json={"current_password": "password123", "new_password": "short"},
        headers=_auth(token),
    )
    assert r.status_code == 422

    r = client.post(
        "/auth/change-password",
        json={"current_password": "password123", "new_password": "newpassword123"},
        headers=_auth(token),
    )
    assert r.status_code == 200, r.text

    # Old password no longer works, new one does.
    r = client.post(
        "/auth/login",
        json={"email": "shop-customer6@example.com", "password": "password123"},
    )
    assert r.status_code == 401
    r = client.post(
        "/auth/login",
        json={"email": "shop-customer6@example.com", "password": "newpassword123"},
    )
    assert r.status_code == 200
