# ONYX Store — Bilingual Fashion E-Commerce

## Overview
A full-featured Arabic/English fashion e-commerce site built with React/TypeScript, featuring a product catalog, cart, wishlist, WhatsApp-based ordering, and a protected admin panel.

## Architecture

### Frontend: `artifacts/onyx-store`
- **Framework:** React + Vite + TypeScript
- **Routing:** Wouter
- **State:** React context hooks (cart, wishlist, auth, language)
- **Styling:** Tailwind CSS
- **Animations:** Framer Motion
- **Port:** Dynamic via `PORT` env var

### Backend: `artifacts/api-server`
- **Framework:** Express + TypeScript
- **File Uploads:** Multer (images/videos)
- **Port:** 8080
- Note: PostgreSQL not connected — app falls back to localStorage (localProducts)

## Key Files

| File | Purpose |
|------|---------|
| `artifacts/onyx-store/src/lib/localProducts.ts` | Product data in localStorage with `sizes[]` and `colors[]` |
| `artifacts/onyx-store/src/lib/colorMap.ts` | Maps color names → hex values |
| `artifacts/onyx-store/src/lib/orders.ts` | Order storage in localStorage |
| `artifacts/onyx-store/src/components/OrderModal.tsx` | Two-step order form: phone + governorate + address → WhatsApp |
| `artifacts/onyx-store/src/components/ProductCard.tsx` | Product card with OrderModal integration, heart animation, color circles |
| `artifacts/onyx-store/src/components/QuickView.tsx` | Quick view modal with color circles (from product.colors) |
| `artifacts/onyx-store/src/components/layout/Navbar.tsx` | Nike-style menu with CSS stagger animation |
| `artifacts/onyx-store/src/pages/admin.tsx` | Admin panel with sizes/colors management per product |
| `artifacts/onyx-store/src/pages/product.tsx` | Product detail page with color circles |
| `artifacts/api-server/src/routes/uploads.ts` | File upload endpoint (multer) |

## Admin Credentials
- Phone: `01214540370`
- Password: `015512705935mki`

## WhatsApp Number
- `201214540380`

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
- Dynamic product scarcity/social proof: changing "remaining stock", "viewing now", and "purchased today" messages on product pages.
- Related products prioritize same category, same collection section, and similar price.
- Admin dashboard now summarizes orders, users, best-selling product, revenue, and coupon usage.
- API product/stat read endpoints return default store data instead of 500 errors when the database tables are unavailable, keeping the storefront preview clean.

## Default Product Data
Products seeded with sizes and colors:
- ONYX Classic Hoodie: sizes S/M/L/XL, colors Black/Charcoal/White
- ONYX Essential Tee: sizes XS/S/M/L/XL, colors Black/White/Gray
- ONYX Cargo Pants: sizes S/M/L/XL/XXL, colors Black/Khaki
- ONYX Black Jacket: sizes M/L/XL, colors Black
