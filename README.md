# Moksha Realty

**Find Your Space. Keep The Grace.**

Advisor-led luxury real estate discovery platform and internal CRM/CMS for **Moksha Realty** (Bengaluru), led by Principal Realtor Neelima Gupta. Built with Next.js App Router, React 19, TypeScript, Tailwind CSS v4, Prisma, PostgreSQL (local & Supabase), and MapLibre GL.

---

## Tech Stack

- **Framework:** Next.js `16.4.6` (App Router, `src/proxy.ts` for Supabase SSR session refresh)
- **UI & Styling:** React `19.3.0`, TypeScript, Tailwind CSS `v4`, `lucide-react`
- **Database & ORM:** PostgreSQL with Prisma `6.19.3` (`prisma/schema.prisma`)
- **Auth & Security:** Signed `HMAC-SHA256` session cookies, `bcryptjs` password hashing, RFC 4226/6238 TOTP 2FA (`AES-256-GCM` encrypted secrets + hashed recovery codes + QR enrollment via `qrcode`), and role-based access control (`SUPER_ADMIN`, `ADMIN`, `DIGITAL_MARKETING`, `SALES_EXECUTIVE`)
- **Maps & Spreadsheets:** `maplibre-gl` (OpenFreeMap Positron/Liberty styles with local worker `/maplibre-gl-worker.mjs`) and `xlsx` for bulk project import
- **Deployment:** Vercel (`scripts/vercel-build.mjs`) + Supabase PostgreSQL (`@supabase/ssr`, `@supabase/supabase-js`)

---

## Project Structure

```text
├── prisma/
│   ├── schema.prisma          # PostgreSQL schema (User, City, Locality, Builder, Project, Property, Lead, LeadActivity, SiteVisit, OwnerSubmission, Testimonial, MediaAsset)
│   └── seed.ts                # Initial Bengaluru seed data & admin accounts
├── public/
│   ├── images/                # Brand, hero, advisor, and project photography
│   ├── google8135b972988b1227.html
│   └── maplibre-gl-worker.mjs
├── scripts/
│   ├── db-sync.mjs            # Schema push, verification & auto-seeding for local/Supabase
│   ├── dev.mjs                # Starts local PostgreSQL sync + Next.js dev server
│   ├── install-hooks.mjs      # Installs .git/hooks/pre-push check
│   ├── pre-push-check.mjs     # Runs prisma validate/generate, tsc --noEmit & clean check
│   └── vercel-build.mjs       # Production Supabase sync + Next.js webpack build
└── src/
    ├── app/
    │   ├── [city]/[locality]/ # Locality guide & corridor pages
    │   ├── api/               # REST API routes (auth, totp, projects, bulk-upload, media, leads, visits, builders, localities, owner-submissions, users, brochure)
    │   ├── app/admin/         # Protected Admin CMS & Lead CRM portal
    │   ├── builders/[slug]/   # Builder portfolio pages
    │   ├── projects/[slug]/   # Project detail pages
    │   ├── services/[slug]/   # Service advisory detail pages
    │   ├── about/             # Advisory & founder profile
    │   ├── bangalore/         # Bengaluru market overview
    │   ├── compare/           # Side-by-side project comparison (up to 3)
    │   ├── contact/           # Consultation & enquiry page
    │   ├── locations/         # Bengaluru corridors & interactive map explorer
    │   ├── post-property/     # Owner property listing submission form
    │   ├── privacy-policy/    # Privacy policy
    │   ├── projects/          # Full project catalogue with filters
    │   ├── properties/        # Resale & rental listings
    │   ├── saved/             # Saved wishlist & saved searches (localStorage)
    │   ├── services/          # Advisory services overview
    │   ├── terms/             # Terms & RERA disclosures
    │   ├── upcoming-projects/ # Pre-launch & new launch showcase
    │   ├── manifest.ts        # Web app manifest
    │   ├── robots.ts          # Robots configuration
    │   └── sitemap.ts         # Dynamic XML + image sitemap
    ├── components/            # Public & Admin client components, UI providers, MapLibre view
    ├── lib/                   # Auth, RBAC roles, TOTP 2FA, DB adapter, Excel parser, Prisma client, SEO JSON-LD, constants
    └── proxy.ts               # Next.js 16 proxy entry point for Supabase SSR
```

---

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy `.env.example` to `.env` (or `.env.local`) and fill in the required values:

- `LOCAL_DATABASE_URL` — Local PostgreSQL connection string for development
- `DATABASE_URL` / `DIRECT_URL` — Supabase PostgreSQL URLs (transaction pooler + direct session)
- `NEXT_PUBLIC_SUPABASE_URL` & `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — Supabase project credentials
- `AUTH_SECRET` — Strong random secret for signing session & MFA challenge cookies
- `NEXT_PUBLIC_SITE_URL` — Canonical public URL (defaults to `https://moksharealty.com`)
- `ADMIN_INITIAL_PASSWORD` / `TEAM_INITIAL_PASSWORD` — Optional initial passwords when running `prisma/seed.ts`

### 3. Sync database & run development server

`npm run dev` automatically verifies/starts local PostgreSQL, runs `prisma db push`, seeds initial data if empty, and starts Next.js (`--webpack`):

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the public site and [http://localhost:3000/app/login](http://localhost:3000/app/login) for Team Sign In (`/app/admin` for the workspace).

---

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Sync local PostgreSQL schema/seed and start Next.js dev server |
| `npm run build` | Production build (`next build --webpack`) |
| `npm run vercel-build` | Sync Supabase schema and run production build |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run ESLint |
| `npm run db:sync` | Validate, generate, push schema, and seed local PostgreSQL |
| `npm run db:sync:supabase` | Sync schema and verify models against remote Supabase PostgreSQL |
| `npm run db:status` | Validate Prisma schema and check live model sync |
| `npm run db:check` | Run pre-push checks (`prisma validate`, `prisma generate`, `tsc --noEmit`) |
| `npm run hooks:install` | Install Git `pre-push` hook running `scripts/pre-push-check.mjs` |
