# Kawaii Store — PRD

## Original problem statement
Build a full-stack e-commerce app "Kawaii Store" — a cute Korean lifestyle shop selling bags, stationery, and calculators. Pastel pink + white, rounded corners, INR pricing, JWT + Google login, Razorpay payment, 10 pages (Home, Product Detail, Cart, Wishlist, Checkout, Order Confirmation, Order Tracking, Login, Account, Admin).

## User personas
- Shopper: browses categories, favourites items, checks out via UPI/cards
- Admin: manages product catalog, updates order status, sees stats

## Tech stack
- FastAPI + MongoDB (motor) + Python 3.11
- React 19 + Tailwind + shadcn/ui + lucide-react + sonner
- Auth: JWT email/password + Emergent Google OAuth (both)
- Payment: Razorpay (placeholder keys → mock fallback)

## Architecture
- `/app/backend/server.py` — routes under `/api` prefix (auth, products, favourites, orders, admin)
- `/app/frontend/src/App.js` — BrowserRouter, AuthProvider, StoreProvider, routes
- `AuthContext` — JWT in localStorage (`kawaii_token`), `/api/auth/me` on mount
- `StoreContext` — cart in localStorage, favourites synced with backend

## Implemented (2026-02)
- **Auth**: signup/login/forgot/reset + Google OAuth session exchange
- **Products**: 9 seeded items + admin CRUD
- **Favourites**: add/list/remove (auth required)
- **Cart**: localStorage-backed with qty controls
- **Checkout**: Indian address form, Razorpay flow (mocks when placeholder keys)
- **Orders**: create, list my orders, public tracking with timeline, admin status update
- **Admin dashboard**: stats (products/orders/revenue), product CRUD, order status manager
- **Category pages**: dedicated `/bags`, `/stationery`, `/calculators` routes
- **Design**: pastel pink + lavender, Poppins/Nunito, kawaii cards, hero with floating image

## Seeded data
- Admin: `akriti.at98@gmail.com` / `Kawaii@Store2025`
- 9 products across Bags, Stationery, Calculators

## Backlog (P1)
- Replace window.confirm in admin with AlertDialog (shadcn)
- Stock check on add-to-cart (block when stock=0)
- Error states + retry on CategoryPage / Admin refresh failures
- Real Razorpay keys → switch from mock verify to HMAC signature verify (already wired)
- Email delivery for forgot-password (currently surfaces dev_token)
- Product search + price filters

## Backlog (P2)
- Wishlist share URL, size/variant selector, coupons, order invoice PDF, admin image upload (vs URL only)

## Known mocks
- Razorpay payment is MOCKED when `RAZORPAY_KEY_ID` starts with `rzp_test_PLACEHOLDER` — `/api/orders/verify` auto-confirms with `mock=true` to keep UX functional.
