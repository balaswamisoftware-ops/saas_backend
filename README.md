# Seva ERP — Backend

Multi-tenant SaaS backend for the Seva CRM. Built with **Node.js + Express + MongoDB (Mongoose) + TypeScript** following a clean, layered, reusable architecture.

## Architecture

```
src/
  config/        env, database connection, logger
  constants/     permission catalogue + role templates (RBAC)
  types/         shared TypeScript interfaces (auth, pagination)
  utils/         ApiError, ApiResponse, asyncHandler, jwt, password, pagination, slugify
  models/        Mongoose schemas (one file per collection)
  core/          REUSABLE engine:
                   BaseRepository  – generic data access
                   BaseService     – tenant-scoping, search, pagination, hooks
                   crudController  – the 5 REST handlers + audit logging
                   crudRouter      – RBAC + validation + controller wiring
                   audit.recorder  – single audit-trail entry point
  middleware/    authenticate (JWT), authorize (RBAC), tenantContext, validate, error
  modules/       one folder per domain (auth, tenants, users, roles, audit, crm, dashboard)
  routes/        central route registry
  seed/          seed + reset scripts
  app.ts         express app factory (security, parsing, routing)
  server.ts      bootstrap (db connect, listen, graceful shutdown)
```

**Code reuse:** a new tenant resource is ~3 lines — define a model, create a
`BaseService`, and add one `buildCrudRouter({...})` entry. It automatically gets
list/get/create/update/delete with pagination, search, RBAC, Zod validation and
audit logging.

## Multi-tenancy & RBAC

- Single database, shared collections. Tenant-owned collections carry a `tenantId`
  and every query is scoped by `BaseService`.
- Two consoles: **platform** (`/platform/*`, `/tenants`) and **tenant**
  (`/t/:slug/*`, mirroring the frontend's `[slug]` routes).
- Permissions are `module:action` strings; roles hold an array of them. `*` and
  `module:*` wildcards are supported. Owner / Super Admin hold `*`.

## Tenant creation flow

`POST /api/v1/tenants` with `{ name, ownerEmail }`:

1. Generates a unique slug.
2. Creates the tenant.
3. Provisions default roles (Owner, Admin, Manager, Employee).
4. Creates the first employee from the email and assigns **Owner**.
5. Returns generated login credentials (temporary password + PIN).

## Audit logs

Every mutation is recorded (`actor`, `module`, `action`, `before`/`after`, ip).
Owners can **revert** supported create/update/delete actions via
`POST /t/:slug/audit-logs/:id/revert`.

## Getting started

```bash
npm install
cp .env.example .env        # MONGODB_URI is preset; change JWT secrets for prod
npm run seed                # creates super admin, plans, demo tenant
npm run dev                 # http://localhost:5000/api/v1
```

### Seeded credentials

| Console  | Email                      | Password      | Notes                |
|----------|----------------------------|---------------|----------------------|
| Platform | `admin@sevacrm.app`        | `Admin@12345` | Super Admin          |
| Tenant   | `owner@srividyapitam.org`  | `Owner@12345` | Owner of `srividyapitam` |

## Key endpoints

```
POST   /api/v1/auth/login            { email, password, tenantSlug? }
POST   /api/v1/auth/refresh          { refreshToken }
GET    /api/v1/auth/me

GET    /api/v1/tenants               (platform)
POST   /api/v1/tenants               create tenant + owner
GET    /api/v1/platform/employees    /roles  /audit-logs  /dashboard/stats

GET    /api/v1/t/:slug/devotees      (+ sevas, bookings, donations,
                                       donation-purposes, events, printers)
GET    /api/v1/t/:slug/employees     /roles  /audit-logs  /dashboard/stats
POST   /api/v1/t/:slug/audit-logs/:id/revert
```

## Scripts

| Script            | Purpose                                  |
|-------------------|------------------------------------------|
| `npm run dev`     | Dev server (nodemon + ts-node)           |
| `npm run build`   | Compile TypeScript to `dist/`            |
| `npm start`       | Run compiled server                      |
| `npm run typecheck` | Type-check without emitting            |
| `npm run seed`    | Seed baseline data                       |
| `npm run db:reset`| Drop the database (destructive)          |
