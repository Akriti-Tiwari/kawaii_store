from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, Cookie
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import bcrypt
import jwt
import httpx
import razorpay
import hmac
import hashlib

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ['DB_NAME']]

JWT_SECRET = os.environ.get('JWT_SECRET', 'change-me')
JWT_ALGO = 'HS256'
JWT_EXPIRY_DAYS = 7

RAZORPAY_KEY_ID = os.environ.get('RAZORPAY_KEY_ID', '')
RAZORPAY_KEY_SECRET = os.environ.get('RAZORPAY_KEY_SECRET', '')
RAZORPAY_ENABLED = bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET and not RAZORPAY_KEY_ID.startswith('rzp_test_PLACEHOLDER'))

razor_client = None
if RAZORPAY_ENABLED:
    try:
        razor_client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
    except Exception:
        razor_client = None

app = FastAPI(title="Kawaii Store API")
api = APIRouter(prefix="/api")
logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)


# ==================== MODELS ====================
class SignupReq(BaseModel):
    email: EmailStr
    password: str
    name: str


class LoginReq(BaseModel):
    email: EmailStr
    password: str


class ForgotReq(BaseModel):
    email: EmailStr


class ResetReq(BaseModel):
    token: str
    new_password: str


class User(BaseModel):
    user_id: str
    email: str
    name: str
    role: str = "user"
    picture: Optional[str] = None
    auth_provider: str = "local"


class Product(BaseModel):
    id: str
    name: str
    category: Literal["Bags", "Stationery", "Calculators"]
    description: str
    price: int  # in INR
    stock: int = 100
    image: str
    featured: bool = False
    created_at: str


class ProductCreate(BaseModel):
    name: str
    category: Literal["Bags", "Stationery", "Calculators"]
    description: str
    price: int
    stock: int = 100
    image: str
    featured: bool = False


class ProductUpdate(BaseModel):
    name: Optional[str] = None
    category: Optional[Literal["Bags", "Stationery", "Calculators"]] = None
    description: Optional[str] = None
    price: Optional[int] = None
    stock: Optional[int] = None
    image: Optional[str] = None
    featured: Optional[bool] = None


class CartItem(BaseModel):
    product_id: str
    quantity: int


class Address(BaseModel):
    name: str
    phone: str
    address: str
    city: str
    state: str
    pincode: str


class CreateOrderReq(BaseModel):
    items: List[CartItem]
    address: Address
    shipping_fee: int = 49


class VerifyPaymentReq(BaseModel):
    order_id: str  # our internal order id
    razorpay_order_id: Optional[str] = None
    razorpay_payment_id: Optional[str] = None
    razorpay_signature: Optional[str] = None
    mock: bool = False


class UpdateOrderStatusReq(BaseModel):
    status: Literal["Order Placed", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"]


# ==================== HELPERS ====================
def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode(), bcrypt.gensalt()).decode()


def verify_password(pw: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pw.encode(), hashed.encode())
    except Exception:
        return False


def make_jwt(user_id: str, role: str) -> str:
    payload = {
        "user_id": user_id,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=JWT_EXPIRY_DAYS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_user_by_id(user_id: str) -> Optional[dict]:
    return await db.users.find_one({"user_id": user_id}, {"_id": 0, "password": 0})


async def get_current_user(request: Request) -> dict:
    """Resolve current user from either JWT bearer (email/password login) OR Emergent session_token cookie."""
    # 1) try Authorization: Bearer <jwt>
    auth = request.headers.get("Authorization") or request.headers.get("authorization")
    if auth and auth.lower().startswith("bearer "):
        token = auth.split(" ", 1)[1].strip()
        # try as JWT
        try:
            payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGO])
            user = await get_user_by_id(payload["user_id"])
            if user:
                return user
        except Exception:
            pass
        # fall through: maybe the bearer is an emergent session token
        sess = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
        if sess:
            user = await get_user_by_id(sess["user_id"])
            if user:
                return user

    # 2) cookie session_token (emergent oauth)
    session_token = request.cookies.get("session_token")
    if session_token:
        sess = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
        if sess:
            expires_at = sess.get("expires_at")
            if isinstance(expires_at, str):
                try:
                    expires_at = datetime.fromisoformat(expires_at)
                except Exception:
                    expires_at = None
            if expires_at and expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at and expires_at > datetime.now(timezone.utc):
                user = await get_user_by_id(sess["user_id"])
                if user:
                    return user

    raise HTTPException(status_code=401, detail="Not authenticated")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin only")
    return user


def clean(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    doc.pop("password", None)
    return doc


# ==================== AUTH ROUTES ====================
@api.post("/auth/signup")
async def signup(body: SignupReq):
    existing = await db.users.find_one({"email": body.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    doc = {
        "user_id": user_id,
        "email": body.email.lower(),
        "name": body.name,
        "password": hash_password(body.password),
        "role": "user",
        "auth_provider": "local",
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(doc)
    token = make_jwt(user_id, "user")
    return {
        "token": token,
        "user": {"user_id": user_id, "email": body.email.lower(), "name": body.name, "role": "user"},
    }


@api.post("/auth/login")
async def login(body: LoginReq):
    user = await db.users.find_one({"email": body.email.lower()})
    if not user or not user.get("password"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(body.password, user["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = make_jwt(user["user_id"], user.get("role", "user"))
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "role": user.get("role", "user"),
        },
    }


@api.post("/auth/forgot")
async def forgot_password(body: ForgotReq):
    user = await db.users.find_one({"email": body.email.lower()})
    # Always respond OK to avoid email enumeration
    if user:
        token = uuid.uuid4().hex
        await db.password_resets.update_one(
            {"user_id": user["user_id"]},
            {"$set": {
                "user_id": user["user_id"],
                "token": token,
                "expires_at": (datetime.now(timezone.utc) + timedelta(hours=1)).isoformat(),
            }},
            upsert=True,
        )
        # In a real app we'd email this token. We surface for dev convenience.
        return {"message": "Password reset link generated", "dev_token": token}
    return {"message": "If the email exists, a reset link was sent"}


@api.post("/auth/reset")
async def reset_password(body: ResetReq):
    rec = await db.password_resets.find_one({"token": body.token}, {"_id": 0})
    if not rec:
        raise HTTPException(status_code=400, detail="Invalid token")
    expires_at = rec.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Token expired")
    await db.users.update_one(
        {"user_id": rec["user_id"]},
        {"$set": {"password": hash_password(body.new_password)}},
    )
    await db.password_resets.delete_one({"token": body.token})
    return {"message": "Password updated"}


@api.post("/auth/oauth/session")
async def oauth_session_exchange(request: Request, response: Response):
    """Exchange Emergent session_id (from URL fragment) for an app session.
    REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    """
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        data = r.json()

    email = (data.get("email") or "").lower()
    name = data.get("name") or email
    picture = data.get("picture")
    session_token = data.get("session_token")
    if not email or not session_token:
        raise HTTPException(status_code=502, detail="Bad OAuth response")

    user = await db.users.find_one({"email": email})
    if not user:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "role": "user",
            "auth_provider": "google",
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
        await db.users.insert_one(doc)
        user = doc
    else:
        await db.users.update_one(
            {"user_id": user["user_id"]},
            {"$set": {"name": name, "picture": picture, "auth_provider": user.get("auth_provider", "google")}},
        )

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user["user_id"],
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })

    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60,
    )

    return {
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "picture": user.get("picture"),
            "role": user.get("role", "user"),
        }
    }


@api.get("/auth/me")
async def auth_me(user: dict = Depends(get_current_user)):
    return clean(user)


@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}


# ==================== PRODUCT ROUTES ====================
@api.get("/products")
async def list_products(category: Optional[str] = None, featured: Optional[bool] = None):
    q: dict = {}
    if category and category.lower() != "all":
        q["category"] = category
    if featured is not None:
        q["featured"] = featured
    items = await db.products.find(q, {"_id": 0}).to_list(500)
    return items


@api.get("/products/{product_id}")
async def get_product(product_id: str):
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    if not p:
        raise HTTPException(404, "Product not found")
    return p


@api.post("/products")
async def create_product(body: ProductCreate, _admin=Depends(require_admin)):
    pid = f"prod_{uuid.uuid4().hex[:10]}"
    doc = body.model_dump()
    doc["id"] = pid
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    await db.products.insert_one(doc)
    return clean(doc)


@api.put("/products/{product_id}")
async def update_product(product_id: str, body: ProductUpdate, _admin=Depends(require_admin)):
    updates = {k: v for k, v in body.model_dump().items() if v is not None}
    res = await db.products.update_one({"id": product_id}, {"$set": updates})
    if res.matched_count == 0:
        raise HTTPException(404, "Product not found")
    p = await db.products.find_one({"id": product_id}, {"_id": 0})
    return p


@api.delete("/products/{product_id}")
async def delete_product(product_id: str, _admin=Depends(require_admin)):
    res = await db.products.delete_one({"id": product_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "Product not found")
    return {"ok": True}


# ==================== FAVOURITES ====================
@api.get("/favourites")
async def list_favourites(user: dict = Depends(get_current_user)):
    fav = await db.favourites.find_one({"user_id": user["user_id"]}, {"_id": 0})
    ids = (fav or {}).get("product_ids", [])
    if not ids:
        return {"product_ids": [], "products": []}
    products = await db.products.find({"id": {"$in": ids}}, {"_id": 0}).to_list(500)
    return {"product_ids": ids, "products": products}


@api.post("/favourites/{product_id}")
async def add_favourite(product_id: str, user: dict = Depends(get_current_user)):
    await db.favourites.update_one(
        {"user_id": user["user_id"]},
        {"$addToSet": {"product_ids": product_id}, "$set": {"user_id": user["user_id"]}},
        upsert=True,
    )
    return {"ok": True}


@api.delete("/favourites/{product_id}")
async def remove_favourite(product_id: str, user: dict = Depends(get_current_user)):
    await db.favourites.update_one(
        {"user_id": user["user_id"]},
        {"$pull": {"product_ids": product_id}},
    )
    return {"ok": True}


# ==================== ORDERS / RAZORPAY ====================
@api.post("/orders/create")
async def create_order(body: CreateOrderReq, user: dict = Depends(get_current_user)):
    if not body.items:
        raise HTTPException(400, "Cart is empty")
    pids = [i.product_id for i in body.items]
    products = await db.products.find({"id": {"$in": pids}}, {"_id": 0}).to_list(500)
    pmap = {p["id"]: p for p in products}
    line_items = []
    subtotal = 0
    for it in body.items:
        p = pmap.get(it.product_id)
        if not p:
            raise HTTPException(400, f"Unknown product {it.product_id}")
        qty = max(1, int(it.quantity))
        line_total = int(p["price"]) * qty
        subtotal += line_total
        line_items.append({
            "product_id": p["id"],
            "name": p["name"],
            "image": p["image"],
            "price": p["price"],
            "quantity": qty,
            "line_total": line_total,
        })
    shipping = max(0, int(body.shipping_fee))
    total = subtotal + shipping
    order_id = f"ord_{uuid.uuid4().hex[:10]}"
    razor_order = None
    if razor_client is not None:
        try:
            razor_order = razor_client.order.create({
                "amount": total * 100,  # paise
                "currency": "INR",
                "receipt": order_id[:40],
                "payment_capture": 1,
            })
        except Exception as e:
            logger.warning(f"Razorpay order create failed, falling back to mock: {e}")

    eta = (datetime.now(timezone.utc) + timedelta(days=5)).isoformat()
    doc = {
        "id": order_id,
        "user_id": user["user_id"],
        "items": line_items,
        "address": body.address.model_dump(),
        "subtotal": subtotal,
        "shipping": shipping,
        "total": total,
        "status": "Order Placed",
        "payment_status": "pending",
        "payment_method": "razorpay" if razor_order else "mock",
        "razorpay_order_id": (razor_order or {}).get("id"),
        "estimated_delivery": eta,
        "history": [{"status": "Order Placed", "at": datetime.now(timezone.utc).isoformat()}],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.orders.insert_one(doc)
    return {
        "order": clean(doc),
        "razorpay": {
            "enabled": razor_client is not None and razor_order is not None,
            "key_id": RAZORPAY_KEY_ID if razor_client is not None else None,
            "order_id": (razor_order or {}).get("id"),
            "amount_paise": total * 100,
            "currency": "INR",
        },
    }


@api.post("/orders/verify")
async def verify_payment(body: VerifyPaymentReq, user: dict = Depends(get_current_user)):
    order = await db.orders.find_one({"id": body.order_id, "user_id": user["user_id"]}, {"_id": 0})
    if not order:
        raise HTTPException(404, "Order not found")

    # MOCK path (used when Razorpay keys are placeholder OR client passes mock=true)
    if body.mock or razor_client is None or not order.get("razorpay_order_id"):
        await db.orders.update_one(
            {"id": body.order_id},
            {"$set": {
                "payment_status": "paid",
                "status": "Confirmed",
                "payment_method": "mock",
            }, "$push": {"history": {"status": "Confirmed", "at": datetime.now(timezone.utc).isoformat()}}},
        )
        return {"ok": True, "mocked": True}

    # Real Razorpay verification
    if not (body.razorpay_order_id and body.razorpay_payment_id and body.razorpay_signature):
        raise HTTPException(400, "Missing razorpay fields")
    msg = f"{body.razorpay_order_id}|{body.razorpay_payment_id}".encode()
    expected = hmac.new(RAZORPAY_KEY_SECRET.encode(), msg, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, body.razorpay_signature):
        raise HTTPException(400, "Invalid signature")
    await db.orders.update_one(
        {"id": body.order_id},
        {"$set": {
            "payment_status": "paid",
            "status": "Confirmed",
            "razorpay_payment_id": body.razorpay_payment_id,
        }, "$push": {"history": {"status": "Confirmed", "at": datetime.now(timezone.utc).isoformat()}}},
    )
    return {"ok": True, "mocked": False}


@api.get("/orders")
async def my_orders(user: dict = Depends(get_current_user)):
    items = await db.orders.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return items


@api.get("/orders/{order_id}")
async def get_order(order_id: str, user: dict = Depends(get_current_user)):
    q = {"id": order_id}
    if user.get("role") != "admin":
        q["user_id"] = user["user_id"]
    o = await db.orders.find_one(q, {"_id": 0})
    if not o:
        raise HTTPException(404, "Order not found")
    return o


@api.get("/orders/track/{order_id}")
async def track_order(order_id: str):
    """Public tracking by order id (no auth) — returns limited fields."""
    o = await db.orders.find_one({"id": order_id}, {"_id": 0})
    if not o:
        raise HTTPException(404, "Order not found")
    return {
        "id": o["id"],
        "status": o["status"],
        "history": o.get("history", []),
        "estimated_delivery": o.get("estimated_delivery"),
        "items": o.get("items", []),
        "total": o.get("total"),
    }


# ==================== ADMIN ====================
@api.get("/admin/orders")
async def admin_orders(_admin=Depends(require_admin)):
    items = await db.orders.find({}, {"_id": 0}).sort("created_at", -1).to_list(500)
    return items


@api.put("/admin/orders/{order_id}/status")
async def admin_update_order(order_id: str, body: UpdateOrderStatusReq, _admin=Depends(require_admin)):
    res = await db.orders.update_one(
        {"id": order_id},
        {"$set": {"status": body.status},
         "$push": {"history": {"status": body.status, "at": datetime.now(timezone.utc).isoformat()}}},
    )
    if res.matched_count == 0:
        raise HTTPException(404, "Order not found")
    o = await db.orders.find_one({"id": order_id}, {"_id": 0})
    return o


@api.get("/admin/stats")
async def admin_stats(_admin=Depends(require_admin)):
    total_products = await db.products.count_documents({})
    total_orders = await db.orders.count_documents({})
    pipeline = [
        {"$match": {"payment_status": "paid"}},
        {"$group": {"_id": None, "rev": {"$sum": "$total"}}},
    ]
    rev_doc = await db.orders.aggregate(pipeline).to_list(1)
    revenue = rev_doc[0]["rev"] if rev_doc else 0
    return {"total_products": total_products, "total_orders": total_orders, "total_revenue": revenue}


# ==================== SEED ====================
SEED_PRODUCTS = [
    {
        "name": "Rilakkuma Tote Bag", "category": "Bags", "price": 799, "stock": 50,
        "description": "A soft beige canvas tote with Rilakkuma print, perfect for daily use.",
        "image": "https://images.unsplash.com/photo-1774389750080-4e4f9abf84c9?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwxfHxwYXN0ZWwlMjBiYWNrcGFjayUyMGFlc3RoZXRpY3xlbnwwfHx8fDE3Nzc3MjUyNDF8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
    {
        "name": "Pastel Crossbody Bag", "category": "Bags", "price": 1199, "stock": 30,
        "description": "Pale pink mini crossbody with gold chain strap.",
        "image": "https://images.unsplash.com/photo-1569097941209-aca563eb07d8?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwyfHxwYXN0ZWwlMjBiYWNrcGFjayUyMGFlc3RoZXRpY3xlbnwwfHx8fDE3Nzc3MjUyNDF8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
    {
        "name": "Aesthetic Zipper Pouch", "category": "Bags", "price": 499, "stock": 80,
        "description": "Lavender zip pouch with cute star pattern, ideal for pencils or cosmetics.",
        "image": "https://images.unsplash.com/photo-1475180429745-7bdddbdf4e3d?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NDQ2NDN8MHwxfHNlYXJjaHwzfHxwYXN0ZWwlMjBiYWNrcGFjayUyMGFlc3RoZXRpY3xlbnwwfHx8fDE3Nzc3MjUyNDF8MA&ixlib=rb-4.1.0&q=85",
        "featured": False,
    },
    {
        "name": "Sanrio Sticky Notes Set", "category": "Stationery", "price": 349, "stock": 120,
        "description": "Set of 5 sticky note pads featuring Hello Kitty and friends.",
        "image": "https://images.unsplash.com/photo-1762318897771-f68b31c0d11f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzZ8MHwxfHNlYXJjaHwxfHxtaW5pbWFsaXN0JTIwcGFzdGVsJTIwc3RhdGlvbmVyeXxlbnwwfHx8fDE3Nzc3MjUyNDB8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
    {
        "name": "Kawaii Washi Tape Pack", "category": "Stationery", "price": 299, "stock": 200,
        "description": "Pack of 6 decorative tapes with floral and pastel designs.",
        "image": "https://images.unsplash.com/photo-1764818958942-f104ba6f8358?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzZ8MHwxfHNlYXJjaHwyfHxtaW5pbWFsaXN0JTIwcGFzdGVsJTIwc3RhdGlvbmVyeXxlbnwwfHx8fDE3Nzc3MjUyNDB8MA&ixlib=rb-4.1.0&q=85",
        "featured": False,
    },
    {
        "name": "Korean Grid Notebook", "category": "Stationery", "price": 449, "stock": 90,
        "description": "Soft cover A5 notebook with dot-grid pages, 160 pages.",
        "image": "https://images.unsplash.com/photo-1765917921173-e43f86bf9c0f?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjY2NzZ8MHwxfHNlYXJjaHwzfHxtaW5pbWFsaXN0JTIwcGFzdGVsJTIwc3RhdGlvbmVyeXxlbnwwfHx8fDE3Nzc3MjUyNDB8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
    {
        "name": "Gel Pen Set (12 colors)", "category": "Stationery", "price": 399, "stock": 150,
        "description": "Pastel-colored gel pens with smooth ink.",
        "image": "https://images.unsplash.com/photo-1531346878377-a5be20888e57?crop=entropy&cs=srgb&fm=jpg&q=85&w=800",
        "featured": False,
    },
    {
        "name": "Pastel Mini Calculator", "category": "Calculators", "price": 649, "stock": 60,
        "description": "Compact pink calculator with large display, ideal for students.",
        "image": "https://images.unsplash.com/photo-1574607383077-47ddc2dc51c4?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwyfHxjYWxjdWxhdG9yJTIwbWluaW1hbCUyMGFlc3RoZXRpY3xlbnwwfHx8fDE3Nzc3MjUyNTR8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
    {
        "name": "Aesthetic Desk Calculator", "category": "Calculators", "price": 999, "stock": 40,
        "description": "Ivory white desk calculator with rounded edges and clean design.",
        "image": "https://images.unsplash.com/photo-1711344397160-b23d5deaa012?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2NjZ8MHwxfHNlYXJjaHwxfHxjYWxjdWxhdG9yJTIwbWluaW1hbCUyMGFlc3RoZXRpY3xlbnwwfHx8fDE3Nzc3MjUyNTR8MA&ixlib=rb-4.1.0&q=85",
        "featured": True,
    },
]


@app.on_event("startup")
async def seed_data():
    # Seed admin
    admin_email = os.environ.get("SEED_ADMIN_EMAIL", "akriti.at98@gmail.com").lower()
    admin_password = os.environ.get("SEED_ADMIN_PASSWORD", "Kawaii@Store2025")
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one({
            "user_id": f"user_{uuid.uuid4().hex[:12]}",
            "email": admin_email,
            "name": "Kawaii Admin",
            "password": hash_password(admin_password),
            "role": "admin",
            "auth_provider": "local",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })
        logger.info(f"Seeded admin user: {admin_email}")
    else:
        # Ensure role is admin and password is the configured one (idempotent)
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"role": "admin", "password": hash_password(admin_password)}},
        )
        logger.info(f"Ensured admin user role+password: {admin_email}")

    # Seed products if collection is empty
    count = await db.products.count_documents({})
    if count == 0:
        for p in SEED_PRODUCTS:
            doc = dict(p)
            doc["id"] = f"prod_{uuid.uuid4().hex[:10]}"
            doc["created_at"] = datetime.now(timezone.utc).isoformat()
            await db.products.insert_one(doc)
        logger.info(f"Seeded {len(SEED_PRODUCTS)} products")


@app.on_event("shutdown")
async def shutdown_db_client():
    mongo_client.close()


@api.get("/")
async def root():
    return {"message": "Kawaii Store API", "razorpay_enabled": razor_client is not None}


# Public Razorpay key (safe — only key id is public)
@api.get("/config/razorpay")
async def razor_config():
    return {"enabled": razor_client is not None, "key_id": RAZORPAY_KEY_ID if razor_client is not None else None}


app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)
