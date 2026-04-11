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
- Premium dark streetwear brand website
- React + Vite frontend, Express 5 backend
- Preview path: `/`
- Features:
  - Homepage with full-screen "OWN THE DARK" hero banner
  - Product catalog with grid view + hover effects
  - Sections: New Collection, Best Sellers, Limited Edition (with countdown timer)
  - WhatsApp order system (no online payment)
  - Admin panel at `/admin` (password: `ONYX2024`)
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
