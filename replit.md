# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Artifacts

### ONYX Store (`artifacts/onyx-store`)
- Premium streetwear brand website — **white/black Nike-style design**
- React + Vite frontend, Express 5 backend
- Preview path: `/`
- Design: Fully responsive (mobile/tablet/desktop), minimal white theme, bold typography
- Features:
  - Homepage with full-screen hero, 2-col mobile product grid, brand promise strip
  - Product catalog: filter sidebar (collapsible on mobile), 2-col grid on mobile
  - ProductCard: always-visible order/cart buttons on mobile, hover overlay on desktop
  - Sections: New Collection, Best Sellers, Limited Edition (countdown timer)
  - WhatsApp order system via OrderModal (address + Egypt governorate selection)
  - Auth system: phone OTP + Gmail, admin detection
  - Admin panel at `/admin` — credentials: `01214540370` / `015512705935mki`
    - Back to store button, mobile sidebar, Dashboard/Products/Users/Orders tabs
    - Product CRUD with localStorage (no API dependency) — `src/lib/localProducts.ts`
      - Default 4 sample products pre-loaded (hoodie, tee, cargo pants, jacket)
      - Full add/edit/delete works without DB connection
    - Categories management with localStorage — `src/lib/localCategories.ts`
    - Users registry, Orders with status management (localStorage)
    - Toast notifications for all save/delete actions
    - New orders badge with 5s polling
  - **localStorage fallback**: shop/home/product pages use `localProducts` when API fails
    - `home.tsx`: newCollection, bestSellers, limitedEdition computed from local store
    - `shop.tsx`: product listing falls back to localStorage immediately
    - `product.tsx`: single product falls back to localStorage by id
  - Help/FAQ page at `/help`
  - Interactive Shadow Creature companion (naming, evolution, emotional states, LocalStorage)

### API Server (`artifacts/api-server`)
- Express 5 REST API
- Preview path: `/api`
- Routes: products, categories, uploads, store stats

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

## Database Schema

- `products` — id, name, description, price, image_url, category, section, in_stock, limited_edition_expiry, sort_order, created_at, updated_at
- `categories` — id, name, slug

## Admin Panel
- URL: `/admin`
- Password: `ONYX2024` (stored in localStorage)
- Features: product CRUD, image upload, category management, store stats dashboard

## Shadow Creature LocalStorage Keys
- `onyx_creature_name` — creature name set by user
- `onyx_orders` — number of completed orders (for creature evolution)
- `onyx_creature_level` — current evolution level (1-4)
- `onyx_admin_auth` — admin authentication flag

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
