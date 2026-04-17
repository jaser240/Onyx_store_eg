# ONYX Store — Smart AI Fashion E-Commerce

## Overview
A full-featured Arabic/English fashion e-commerce site built with React/TypeScript, featuring an AI chat assistant powered by **Gemini** (via Replit AI Integrations), a product catalog, cart, wishlist, WhatsApp-based ordering, loyalty points, affiliate referrals, coupons, auto invoice PDF, and a comprehensive admin panel with analytics, affiliate rankings, AI performance metrics, and smart notifications.

## Architecture

### Frontend: `artifacts/onyx-store`
- **Framework:** React + Vite + TypeScript
- **Routing:** Wouter
- **State:** React context hooks (cart, wishlist, auth, language) plus localStorage persistence
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Port:** Dynamic via `PORT` env var

### Backend: `artifacts/api-server`
- **Framework:** Express + TypeScript
- **AI:** Gemini 2.5 Flash via `@workspace/integrations-gemini-ai`
- **File Uploads:** Multer (images/videos)
- **Database:** PostgreSQL via Drizzle ORM (conversations + messages tables for AI chat)
- **Port:** 8080

## Key Files

| File | Purpose |
|------|---------|
| `artifacts/onyx-store/src/lib/localProducts.ts` | Product data in localStorage with `sizes[]` and `colors[]` |
| `artifacts/onyx-store/src/lib/colorMap.ts` | Maps color names → hex values |
| `artifacts/onyx-store/src/lib/orders.ts` | Order storage in localStorage including coupons, point redemption, points earned, and affiliate fields |
| `artifacts/onyx-store/src/lib/coupons.ts` | Coupon CRUD, validation, and redemption tracking |
| `artifacts/onyx-store/src/lib/rewards.ts` | Loyalty points, welcome bonus, referral capture, affiliate tracking, reward settings, and transaction history |
| `artifacts/onyx-store/src/components/OrderModal.tsx` | Checkout form with coupon validation, points redemption, rewards processing, and WhatsApp message generation |
| `artifacts/onyx-store/src/components/ProductCard.tsx` | Product card with OrderModal integration, heart animation, color circles |
| `artifacts/onyx-store/src/components/QuickView.tsx` | Quick view modal with color circles (from product.colors) |
| `artifacts/onyx-store/src/components/AIChat.tsx` | AI chat with Gemini, 10 msg/day limit, product cards, stagger animation, typing dots |
| `artifacts/onyx-store/src/components/layout/Navbar.tsx` | Nike-style menu with CSS stagger animation |
| `artifacts/onyx-store/src/pages/admin.tsx` | Admin panel with products, categories, users, orders, coupons, loyalty settings, affiliate leaderboard, and dashboard stats |
| `artifacts/onyx-store/src/pages/my-orders.tsx` | Order tracking page with progress steps and points history |
| `artifacts/onyx-store/src/pages/account.tsx` | Full user dashboard — 5 tabs: Orders, Points, Affiliate Link, Wishlist, Profile (edit username/name/phone/email) |
| `artifacts/onyx-store/src/hooks/useAuth.tsx` | Auth context with registry-based sign-up/sign-in, username system, uniqueness indexes, password reset |
| `artifacts/onyx-store/src/components/AuthModal.tsx` | Full sign in / sign up / forgot-password flows — includes username field |
| `artifacts/onyx-store/src/pages/product.tsx` | Product detail page with scarcity messages and related products |
| `artifacts/api-server/src/routes/ai/index.ts` | Gemini chat routes with smart product recommendations |
| `artifacts/api-server/src/routes/uploads.ts` | File upload endpoint (multer) |
| `artifacts/api-server/src/routes/categories.ts` | Category API with fallback data when database tables are unavailable |
| `lib/integrations-gemini-ai/` | Gemini AI client wrapper (env: AI_INTEGRATIONS_GEMINI_BASE_URL, AI_INTEGRATIONS_GEMINI_API_KEY) |
| `artifacts/api-server/src/routes/ai/geminiRotation.ts` | Key rotation utility: tries Replit integration → GEMINI_KEY_1..10 on rate-limit |

## Admin Credentials
- Email: `onyxstore.1eg@gmail.com`
- Password: `015512705935mki`

## WhatsApp Number
- `201214540380`

## Rewards and Affiliate Defaults
- Welcome bonus: 50 points on first customer account creation
- Earning rate: 1 point per 10 EGP spent
- Redemption value: 1 point = 0.5 EGP discount
- Affiliate commission: 10% of referred order total
- Referral link format: `/?ref=USER_ID`, where `USER_ID` is the user's phone or email

## Features Implemented
- Bilingual UI (Arabic/English toggle)
- Product catalog with sections: new_collection, best_sellers, limited_edition
- Per-product sizes (`sizes: string[]`) and colors (`colors: string[]`)
- Color circle selectors on product page, QuickView, and ProductCard
- OrderModal: collects phone, governorate (27 Egypt governorates), address before opening WhatsApp
- Cart, Wishlist with localStorage persistence
- Recently viewed products
- Nike-style mobile menu with CSS stagger animation (80ms delay per item)
- Heart pulse animation on wishlist toggle
- Admin panel: product CRUD with sizes/colors tag management, categories, users, orders
- Order tracking with status management in admin
- Coupon system: admin can create, stop/start, and delete discount codes with percentage, expiry date, and usage limit; checkout validates and redeems coupons.
- Loyalty points: customers receive a first signup bonus, earn points from orders, redeem points at checkout, and see balance/history in the account page.
- Affiliate marketing: referral links are captured from `?ref=`, referred buyers are linked on account creation, commissions are tracked per order, and admin can review top affiliates.
- Admin loyalty settings: points earning rate, point value, welcome bonus, and affiliate commission percentage are configurable.
- Dynamic product scarcity/social proof: changing "remaining stock", "viewing now", and "purchased today" messages on product pages.
- Related products prioritize same category, same collection section, and similar price.
- Admin dashboard summarizes orders, users, best-selling product, revenue, coupon usage, total available points, and affiliate commissions.
- API product/stat/category read endpoints return default store data instead of 500 errors when the database tables are unavailable, keeping the storefront preview clean.
- **AI Chat (Gemini):** Hybrid AI — general questions use Gemini, product-related questions show product cards; 10 messages/day limit with reset every 24h; animated typing dots, stagger message animations; fixed position for keyboard compatibility.
- **Username system:** Unique username required at signup, editable twice per 30 days; indexed in localStorage.

## Default Product Data
Products seeded with sizes and colors:
- ONYX Classic Hoodie: sizes S/M/L/XL, colors Black/Charcoal/White
- ONYX Essential Tee: sizes XS/S/M/L/XL, colors Black/White/Gray
- ONYX Cargo Pants: sizes S/M/L/XL/XXL, colors Black/Khaki
- ONYX Black Jacket: sizes M/L/XL, colors Black

## Auth System
- Registry: `onyx_users_registry_v2` (localStorage), phone index: `onyx_phone_index`, email index: `onyx_email_index`, username index: `onyx_username_index`
- Current session: `onyx_user` (localStorage)
- Flows: Sign Up (name + username + phone/email + password + confirm), Sign In (email/phone/username + password), Forgot Password
- Admin account: `onyxstore.1eg@gmail.com` — gets full admin dashboard access
- Username constraints: 3+ chars, alphanumeric + underscores + Arabic allowed, unique, changeable 2x per 30 days
