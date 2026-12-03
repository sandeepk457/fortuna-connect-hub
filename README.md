# Fortuna Connect Hub — Fresh Project Foundation

A fresh starter inspired by the **Fortuna Star Gate POS** project structure and UI patterns. Connect Hub has a separate product identity and modules. It contains two frontend applications and one shared API workspace:

- `apps/admin` — main Fortuna Connect Hub admin portal (Next.js / React / TypeScript)
- `apps/website` — basic PepsiCo–Jaipuria Beverages demo showcase (Next.js, port 3001)
- `apps/api` — shared API foundation (Express, port 4000)

The admin portal is the primary development focus. The public showcase is intentionally basic and for demonstration only. This starter is not yet a production-integrated publishing platform.


## Requirements
- Node.js 22 LTS recommended
- npm
- PostgreSQL 15+ when database/auth workflows are being developed

## Install
Run from the repository root:

```powershell
npm install
```

## Run applications
Start each in its own terminal from the root folder:

```powershell
npm run dev:admin
```
Admin portal: http://localhost:3000

```powershell
npm run dev:website
```
Demo website: http://localhost:3001

```powershell
npm run dev:api
```
API foundation: http://localhost:4000/api/health

## Admin database/auth foundation
The copied Star Gate starter's login/database foundation is included as a starting point but must be reviewed and adapted to Connect Hub's tenant, user and role schema before enabling it. Do not point it at Fortuna SIMS or Star Gate POS databases. Create a separate database, e.g. `fortuna_connecthub_db`, and use the `.env.example` as a template only after schema review.


## Brand assets
- `apps/admin/public/brand/fortuna-logo.png` — supplied Fortuna logo, cropped and white background made transparent for UI use
- `apps/admin/public/brand/connect-hub-logo.png` — supplied Connect Hub logo
- Both assets are also copied into the demo website's public brand folder.

Brand colors: Fortuna Red `#C8102E`; Fortuna Blue `#005F99`.


## Included demo modules
Dashboard, Product Catalog, Categories, Pricing Management, Promotions & Offers, Banner Studio, Content Pages, Website Preview, Publishing Center, Publish Schedule, Version History, Analytics, Reports, Audit History, Users & Roles, Website Integration, Workspace Settings.


## Current boundaries
- Dashboard and module lists contain illustrative sample data.
- Module pages are starter screens with search and CSV export where sample records exist.
- Website is a visual demo showcase; it currently uses local sample product values.
- API endpoints return sample data; database persistence, authentication, publication snapshots, cache invalidation and admin/public security boundaries are not implemented yet.
- Public website is not yet connected to admin changes. The planned publish flow will expose only a successful published snapshot, never admin drafts.
- PepsiCo/Jaipuria assets and branding are placeholders for demo presentation; replace with approved/client-provided assets when available.

## Recommended next build sequence
1. Run the project and inspect the Star Gate-inspired shell.
2. Finalise Connect Hub module UI and sample interactions.
3. Create Connect Hub-specific database migrations and role/permission model.
4. Implement Product, Category, Price, Promotion, Banner and Content CRUD APIs.
5. Build versioned publish snapshots, preview, publish, rollback and audit.
6. Connect the public website to the public read-only API.
7. Test the demo story: draft price change → preview → publish → storefront displays new price.
