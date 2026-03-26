# RV Marketplace — Complete Technical & Product Description

## Project Overview

**RV Marketplace** is a full-stack AI-powered RV buying marketplace built as a monorepo web application. It is designed to bring CarGurus-style pricing transparency, AI-guided buying assistance, and modern spatial AR technology to the RV industry — a $35.9B market that has historically been opaque and dealer-controlled.

The platform targets:
- **Buyers** who want data-driven confidence before purchasing a high-ticket RV ($15K–$500K+)
- **Sellers** who want to list their RV and connect with serious buyers
- **Dealers** who can subscribe for enhanced listing tools and analytics

---

## Tech Stack

### Monorepo Structure (pnpm workspaces)
The project is structured as a pnpm monorepo with the following packages:

| Package | Path | Purpose |
|---|---|---|
| `@workspace/rv-marketplace` | `artifacts/rv-marketplace/` | React frontend SPA |
| `@workspace/api-server` | `artifacts/api-server/` | Express.js REST API |
| `@workspace/db` | `lib/db/` | Drizzle ORM schema + seed |
| `@workspace/api-client-react` | `lib/api-client-react/` | Auto-generated TanStack Query hooks |
| `@workspace/api-zod` | `lib/api-zod/` | Shared Zod validation schemas |
| `@workspace/integrations-anthropic-ai` | `lib/integrations-anthropic-ai/` | Anthropic Claude SDK wrapper |

### Frontend
- **React 18** with TypeScript
- **Vite** (build tool, dev server, proxy)
- **Wouter** (client-side routing — lightweight alternative to React Router)
- **TanStack Query (React Query)** for server state / data fetching
- **Tailwind CSS** for all styling
- **Recharts** for price history line charts
- **`qrcode.react`** for QR code generation
- **`@google/model-viewer`** + **Three.js** for 3D and WebXR augmented reality
- **`date-fns`** for date formatting
- **Lucide React** for icons
- **Custom SVG-based isometric 3D dimension viewer** (hand-coded, no library)

### Backend
- **Node.js** + **Express.js** REST API
- **Drizzle ORM** for type-safe PostgreSQL queries
- **PostgreSQL** (Replit-managed, accessed via `DATABASE_URL`)
- **Anthropic Claude** (model: `claude-sonnet-4-6`, max_tokens: 8192) for AI Outfitter chat
- **OpenID Connect (OIDC) with PKCE** for authentication (Replit Auth)
- Session management with PostgreSQL session store (`connect-pg-simple`)
- API proxied through Vite at `/api` → `http://localhost:8080`

### Design System
- **Brand**: RV Marketplace
- **Primary green**: `#004329`
- **Dark/near-black**: `#1b1c1c`
- **Amber/accent**: `#924c00`
- **Muted text**: `#707972`
- **Background**: `#faf9f8`
- **Display font**: Custom display face (font-display class)
- **Design philosophy**: High-contrast editorial, bold type, premium outdoor-lifestyle feel

---

## Database Schema

All tables are managed by Drizzle ORM. The schema is split across several files:

### `listings` table
The core inventory table. Each row represents one RV listing.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | Auto-increment ID |
| `title` | text | Full listing title (e.g., "2024 Tiffin Allegro Bus 45OPP") |
| `make` | text | Manufacturer (e.g., "Tiffin", "Winnebago") |
| `model` | text | Model name |
| `year` | integer | Model year |
| `type` | text | RV type: class_a, class_b, class_c, fifth_wheel, travel_trailer, toy_hauler, popup_camper |
| `price` | real | Asking price in USD |
| `market_value` | real | AI/market-estimated fair value |
| `deal_score` | text | Computed deal rating: great_deal, good_deal, fair_deal, high_price, overpriced |
| `deal_savings` | real | Dollar amount saved vs. market value |
| `mileage` | integer | Miles (for motorhomes) |
| `length` | real | Overall length in feet |
| `width_ft` | real | Width in feet |
| `height_ft` | real | Height in feet |
| `slides` | integer | Number of slide-outs |
| `sleeps` | integer | Sleeping capacity |
| `location` | text | City, State |
| `state` | text | Two-letter state code |
| `dealer_name` | text | Selling dealer name |
| `dealer_id` | integer | FK to dealers table |
| `images` | jsonb (string[]) | Array of image URLs |
| `days_on_market` | integer | How long listed |
| `condition` | text | excellent, good, fair, needs_work |
| `is_new` | boolean | New vs. used |
| `is_featured` | boolean | Featured listing flag |
| `vin` | text | Vehicle Identification Number |
| `description` | text | Free-text listing description |
| `features` | jsonb (string[]) | Array of amenity strings |
| `dry_weight` | real | Dry weight in lbs |
| `gvwr` | real | Gross Vehicle Weight Rating in lbs |
| `hitch_weight` | real | Hitch weight in lbs (for towables) |
| `fresh_water` | real | Fresh water tank capacity (gallons) |
| `grey_water` | real | Grey water tank capacity |
| `black_water` | real | Black water tank capacity |
| `generator` | boolean | Has generator |
| `solar` | boolean | Has solar panels |
| `awning` | boolean | Has awning |
| `outdoor_kitchen` | boolean | Has outdoor kitchen |
| `washer_dryer` | boolean | Has washer/dryer |
| `price_history` | jsonb | Array of `{date, price}` objects for price trend chart |
| `created_at`, `updated_at` | timestamp | Record timestamps |

**Deal Score Thresholds** (computed from price vs. market_value):
- `great_deal`: price is ≥10% below market value
- `good_deal`: price is 5–10% below market value
- `fair_deal`: price is within 5% of market value
- `high_price`: price is 5–15% above market value
- `overpriced`: price is >15% above market value

### `dealers` table
Each RV seller/dealership.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | |
| `name` | text | Dealer name |
| `city`, `state` | text | Location |
| `phone` | text | Contact phone |
| `rating` | real | Star rating (0–5) |
| `review_count` | integer | Number of reviews |
| `avg_response_time` | text | E.g., "< 2 hours" |
| `beginner_friendly` | boolean | Good for first-time buyers |
| `years_in_business` | integer | |
| `total_listings` | integer | Active listing count |

### `users` table
Authenticated user accounts (Replit Auth OIDC).

| Column | Type | Description |
|---|---|---|
| `id` | varchar PK | UUID (gen_random_uuid) |
| `email` | varchar unique | |
| `first_name`, `last_name` | varchar | |
| `profile_image_url` | varchar | Avatar URL |
| `driveway_length_ft` | integer | Stored driveway size for fit checker |
| `driveway_width_ft` | integer | |
| `created_at`, `updated_at` | timestamp with timezone | |

### `sessions` table
PostgreSQL session store for auth (connect-pg-simple).

| Column | Type |
|---|---|
| `sid` | varchar PK |
| `sess` | jsonb |
| `expire` | timestamp |

### `saved_listings` table
User bookmarks/favorites. Unique constraint on (user_id, listing_id).

### `saved_searches` table
Named saved filter sets. Stores a `filters` jsonb object per user.

### `price_alerts` table
Per-listing or per-type price alerts. Includes `target_price` and `triggered` flag.

### `dealer_messages` table
Direct messages from users to dealers about specific listings.

### `sell_leads` table
Seller listing submissions (from the "Sell Your RV" form).

| Column | Type | Description |
|---|---|---|
| `name`, `email`, `phone` | varchar | Seller contact |
| `year`, `make`, `model`, `type` | various | RV details |
| `condition` | varchar | Condition rating |
| `asking_price` | real | Desired price |
| `description` | text | Free text |
| `photos` | jsonb (string[]) | Photo filenames |

### `contact_submissions` table
Website contact form submissions.

### `campgrounds` table
Campground database for trip planning.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | |
| `name` | varchar | Campground name |
| `description` | varchar(1000) | |
| `state` | varchar(2) | State abbreviation |
| `city` | varchar | |
| `lat`, `lon` | real | GPS coordinates |
| `hookup_type` | varchar | full_hookup, partial, dry_camping, etc. |
| `max_rv_length` | integer | Max allowed RV length in feet |
| `total_sites` | integer | |
| `nightly_rate_min`, `nightly_rate_max` | real | Price range |
| `booking_url` | varchar(500) | External booking link |
| `amenities` | jsonb (string[]) | Array of amenity strings |
| `campground_type` | varchar | national_park, state_park, koa, private, etc. |
| `image_url` | varchar | Photo URL |
| `phone` | varchar | |

### `trips` table
User-created road trip itineraries.

| Column | Type | Description |
|---|---|---|
| `id` | serial PK | |
| `user_id` | varchar | FK → users (cascade delete) |
| `name` | varchar | Trip name |
| `start_date`, `end_date` | varchar(10) | ISO date strings |
| `notes` | varchar(2000) | |
| `status` | varchar | planning, active, completed |
| `share_token` | varchar(64) | For public share links |

### `trip_stops` table
Individual stops within a trip (campgrounds or waypoints).

### `analytics_events` table
Anonymous user behavior tracking. Event types: page_view, listing_view, search, tow_check, outfitter_session.

### `outfitter_conversations` table
Persisted AI Outfitter chat conversations linked to users.

---

## Backend API Routes

Base URL: `/api` (proxied through Vite in development)

### Listings (`/api/listings`)

**GET `/api/listings`** — Paginated listings with full filtering
- Query params: `type`, `minPrice`, `maxPrice`, `state`, `make`, `minYear`, `maxYear`, `search`, `dealScore`, `dealer`, `limit` (max 100), `offset`, `sort` (newest, best_deal, price_asc, price_desc)
- Returns: `{ listings: Listing[], total: number }`
- All deal scores are computed server-side from price vs. market_value

**GET `/api/listings/:id`** — Single listing detail
- Returns full listing + dealer info

**GET `/api/search-filters`** — Available filter options (unique makes, states, types)

**POST `/api/tow-match`** — Tow vehicle compatibility check
- Body: `{ make: string, model: string, year: string }`
- Queries the listing's `hitch_weight` against the tow vehicle's capacity
- Returns: `{ compatible: boolean, towRating: number, notes: string }`

**POST `/api/sell`** — Create a sell lead
- Body: seller contact + RV details + condition + price

### Authentication (`/api/auth`)

**GET `/api/auth/login`** — Initiates Replit OIDC flow (redirects to Replit identity)
**GET `/api/auth/callback`** — Handles OIDC callback, creates session, upserts user
**GET `/api/auth/logout`** — Clears session cookie
**GET `/api/auth/me`** — Returns current authenticated user or `{ user: null }`
- Mobile: POST `/api/auth/exchange-code`, POST `/api/auth/mobile-logout`

### AI Outfitter (`/api/outfitter`)

**POST `/api/outfitter/chat`** — Main AI chat endpoint
- Calls Anthropic Claude (claude-sonnet-4-6, max_tokens: 8192)
- Full system prompt implementing Sobel University "Golden Ticket" sales methodology
- Claude extracts a structured buyer profile as a `<profile>` JSON block appended to each response
- The profile tracks: rvType, useCase, activities, travelers, hasKids, hasPets, hasTrade, towVehicle, paymentType, minBudget, maxBudget, monthlyPayment, minLength, maxLength, mustHaves, timeline, experience, campingStyle
- Profile completeness is computed as a percentage (drives the "profile % complete" UI)
- **Conversation rules**: ONE question at a time; NEVER proactively ask about features; match on lifestyle not spec checklist; ask "payments or cash?" never "what's your budget?"; gently expand size parameters using the "stretch technique"
- After profile is complete enough, Claude queries the DB and returns matching listings

**GET `/api/outfitter/recommendations`** — Live listing recommendations based on current profile

### User Features (`/api/user`)

**GET/POST `/api/saved-listings`** — Get or toggle saved listings
**GET `/api/saved-searches`** — Get saved searches
**POST `/api/saved-searches`** — Save a search filter set
**GET/POST `/api/price-alerts`** — Price alerts management
**POST `/api/messages`** — Send a message to a dealer
**GET `/api/messages`** — Get user's message threads

### Trip Planning (`/api/trips`)

**GET `/api/trips`** — Get user's trips
**POST `/api/trips`** — Create a trip
**GET `/api/trips/:id`** — Trip detail with stops
**PATCH `/api/trips/:id`** — Update trip
**DELETE `/api/trips/:id`** — Delete trip
**POST `/api/trips/:id/stops`** — Add a campground stop
**DELETE `/api/trips/:id/stops/:stopId`** — Remove a stop

**GET `/api/campgrounds`** — Search campgrounds
- Query params: `state`, `hookupType`, `maxRvLength`, `search`

### Analytics (`/api/analytics`)

**POST `/api/analytics/event`** — Track an event (page_view, listing_view, etc.)
**GET `/api/analytics/dashboard`** — Owner analytics dashboard (admin-key protected)
- Returns: total listings, total views, search volume, outfitter sessions, deal score distribution, top states, top RV types, recent events

### Admin (`/api/admin`)

Protected by `x-admin-key` header (env var ADMIN_KEY).

**GET `/api/admin/stats`** — Full platform statistics
**POST `/api/admin/seed`** — Re-seed the database

### Health (`/api/health`)

**GET `/api/health`** — Server health check (returns `{ status: "ok" }`)

---

## Frontend Pages & Features

### Home (`/`)
- Full-viewport hero section with outdoor photography background, "CHASE THE HORIZON." headline in bold display type
- Animated stat pills: 4x4 Drive, 420 sq ft Living Space, 06 Guests Sleeps
- Two-column card section: AI Outfitter CTA (left) + Sell Your RV CTA (right)
- Dynamic inventory count section: "XXX Premium RVs Ready for Adventure" — count fetched live from `/api/listings?limit=1` to get the real total, with skeleton loading animation
- "Get Off the Grid" feature highlights section
- Full responsive navigation with search overlay, saved icon, account icon, Sign In button

### Browse (`/browse`)
- Full inventory grid with sidebar filters
- **Filters**: RV type (tabs: All, Class A, Class B, Class C, Fifth Wheel, Travel Trailer, Toy Hauler), price range sliders, state dropdown, make dropdown, deal score filter (Great Deal, Good Deal), year range
- **Search**: Full-text search with 500ms debounce
- **Sort**: Newest, Best Deal, Price Low→High, Price High→Low
- **Listing cards**: Photo, title, deal score badge (color-coded), price, market value, savings, location, days on market, key specs (length, sleeps, slides)
- **Save search**: Authenticated users can save the current filter set with a custom name
- URL query string sync: filters reflected in URL for shareable links
- Analytics tracking on page view and search events
- Pagination with offset

### Listing Detail (`/listing/:id`)
- Full-width photo gallery (1–3 images, prev/next arrows, thumbnail strip)
- Header with year, type, condition badge, location, days on market, price, market value estimate, deal score badge
- **Price Analysis section**: Deal score badge (Great Deal / Good Deal / Fair Deal / High Price / Overpriced), savings amount, price history line chart (Recharts), explanation copy
- **Spec pills**: Length, Sleeps, Slides, Dry Weight
- Description text
- Included Amenities checklist (two-column grid of features)
- **3D Dimension Viewer**: Custom SVG isometric 3D box drawn to exact L×W×H proportions. Color-coded by RV type (Class A = blue, Travel Trailer = orange, Fifth Wheel = red, etc.). Dimension labels (L ft long, W ft wide, H ft tall). Shown when listing has dimensions.
- **AR Driveway Fit Card**: Dark green card. On desktop: QR code pointing to `/ar?length=X&width=Y&height=Z&name=...` with copy "Scan with your phone's camera to place this RV at life-size scale in your actual driveway." On mobile: direct "Open AR Driveway Viewer →" button.
- **Right sidebar (sticky)**:
  - Price, Contact Dealer button, Calculate Payments button
  - Save (heart) and Price Alert (bell) buttons
  - Offered By: dealer name, location, star rating + review count
  - Free-text message box to contact dealer directly
  - Tow Match card: displays typical tow rating for this RV type
  - **Will It Fit? / Driveway Fit Checker**: Two inputs (Driveway Length ft, Driveway Width ft) + "Check Fit" button → returns pass/fail with RV's actual dimensions
- Analytics: listing view event fired once per session

### AI Outfitter (`/outfitter`) — "New" badge in nav
- Split layout: Chat (2/3 width) + Recommendations panel (1/3 width)
- **Conversation header**: "Plan Your Expedition" headline
- **Profile progress bar**: Percentage of buyer profile completed (9 stages: greeting → want → use → activities → who → tow_vehicle → budget → matching → complete)
- **Message stream**: Scrollable chat history. AI messages (left-aligned, green avatar with Sparkles icon). User messages (right-aligned, dark background).
- **Input area**: Text input with Send button, mic icon, attachment icon (decorative)
- **Stage indicator chips**: Shows current conversation stage
- **Live Recommendations panel**: Shows matching listing cards as the profile fills in. Each card has image, title, price, deal score, key specs, and "View Listing" link.
- The AI follows the Golden Ticket methodology: asks one question at a time, listens more than talks, never asks about features proactively, recommends less expensive options when they fit better

### Trip Planner (`/trips`)
- Lists user's saved trips
- Create new trip button → opens name/date/notes form
- Each trip card shows name, dates, status, number of stops

### Trip Detail (`/trips/:id`)
- Trip stops map
- Add campground stop with state/hookup-type filters
- Campground search results with name, location, hookup type, max RV length, nightly rate, amenities
- Book button linking to external booking URL

### AR Driveway Fit (`/ar`)
- **Purpose**: Mobile-first page for placing a life-size RV model in your real driveway using augmented reality
- **RV Size Selector**: Dropdown with 5 presets (28' Travel Trailer, 36' Fifth Wheel, 40' Class A, 25' Class C, 19' Class B Van). Accepts custom dimensions from URL query params `?length=X&width=Y&height=Z&name=...` (pre-loaded when scanned from a listing QR code)
- **3D/AR Viewer** (powered by `@google/model-viewer`):
  - On mobile: renders interactive 3D model with "📍 Place RV in My Driveway" AR button
  - AR modes: WebXR (Android Chrome), Scene Viewer (Android), iOS Quick Look (native ARKit)
  - `ar-scale="fixed"` ensures the RV renders at real-world scale
  - Dimension overlay (top-right): L ft long / W ft wide / H ft tall
- **Desktop view**: Shows a dark green card with a large QR code (180×180px) linking to the current `/ar?...` URL — scanning opens the AR experience on phone
- **WebGL detection**: Checks for WebGL support before loading model-viewer. If unavailable (old device, headless environment), shows a clean fallback: "3D viewer requires a compatible device" with dimension stats
- **Error boundary**: React class component catches any model-viewer crashes and falls back gracefully
- **How It Works modal**: 5-step walkthrough shown on first mobile visit (stored in localStorage)
- **Dimension cards**: L / W / H displayed numerically below the viewer
- **AR Tips**: 4 tips for best AR results (outdoor lighting, slow movement, driveway start point, walk-around technique)
- **Legal disclaimer**: "Visual guide only. Always measure your driveway..."
- **Reset button**: Returns to default preset

### Sell Your RV (`/sell`)
- 3-step form with progress indicator
- **Step 1 — RV Details**: Year (number input), Make (text), Model (text), RV Type (button group: Class A/B/C, Fifth Wheel, Travel Trailer, Toy Hauler, Popup Camper), Condition (button group: Excellent/Good/Fair/Needs Work), VIN (text), Mileage/Hours (number), Asking Price (number), Photo Upload (file input: multiple images, shows filenames as preview chips)
- **Step 2 — Description**: Free-text description area
- **Step 3 — Contact Info**: Name, Email, Phone
- **Success screen**: "Submission Received!" with green checkmark — "Our team will review your submission and reach out within 1–2 business days"
- Submission POSTs to `/api/sell` which creates a `sell_leads` record

### Account (`/account`)
- Requires authentication
- Profile display: name, email, avatar
- Driveway dimensions input (saved to user record for fit checker pre-fill)
- Sign out button

### Saved Listings (`/saved`)
- Grid of bookmarked listings (requires auth)
- Same ListingCard component as Browse

### Saved Searches (`/searches`)
- List of named saved filter sets
- Each shows filter summary + "Browse" link that reconstructs the URL

### Price Alerts (`/alerts`)
- List of price alerts
- Shows target price vs. current price per listing
- Triggered indicator

### Messages (`/messages`)
- Dealer message threads

### Finance Calculator (`/finance`)
- Washington State RV financing calculator
- Down payment, loan term, interest rate inputs
- Monthly payment output
- Sales tax calculation (WA state rates + zip code lookup)
- Total cost of ownership breakdown

### Tow Guide (`/tow-guide`)
- Reference guide for tow vehicle compatibility
- By vehicle type/class

### Discover (`/discover`)
- Editorial content: lifestyle articles, gear guides, RV categories

### About (`/about`)
- Company mission: "RV shopping shouldn't feel like a gamble"
- Deal scoring methodology explanation
- Team description

### Terms (`/terms`) and Privacy (`/privacy`)
- 8-section placeholder legal pages with effective date (March 24, 2026) and contact email
- Properly linked from footer

### Contact (`/contact`)
- Contact form → creates contact_submissions record

### Dealers (`/dealers`)
- Dealer directory

### Admin (`/admin`)
- Admin key protected analytics dashboard
- Total listings, total views, search volume, outfitter session count
- Deal score distribution pie chart
- Top states by listing count
- Top RV types by listing count
- Recent analytics events feed

### Not Found (`/404`)
- 404 page with back navigation

---

## Key Frontend Components

### `<Layout />`
- Sticky top navigation bar with logo, nav links, search icon, saved icon, account icon, Sign In button, "Shop RVs" CTA button
- Mobile hamburger menu
- Search overlay (full-screen keyword search)
- Full footer: RV Marketplace branding, Company links (About, Contact, For Dealers), Support links (AI Outfitter, Trip Planner, Towing Guide), Newsletter email input, Copyright, Terms and Privacy links

### `<ListingCard />`
- Used throughout Browse, Saved, Recommendations
- Image with lazy loading, deal score badge (color-coded pill), title, price, market value, savings amount, location, days on market, specs row (length, sleeps, slides)

### `<RvDimensionViewer />`
- Pure SVG isometric 3D box
- Props: lengthFt, widthFt, heightFt, rvType
- Computes isometric projection geometry at 30° angle
- Colors by RV type from a TYPE_COLORS map
- Dimension labels with measurement lines
- DimPill badges below the SVG

### `<DrivewayFitChecker />`
- Two inputs: driveway length (ft), driveway width (ft)
- Compares against listing's actual length and widthFt
- Returns: "✓ Fits!" or "⚠ Won't Fit" with specific reason

### `<DrivewayFitBadge />`
- Compact inline badge version of the fit checker result

### `<SearchOverlay />`
- Full-screen search overlay triggered from nav search icon
- Real-time results as you type
- Shows listing cards in results

---

## Authentication System

**Method**: Replit Auth — OpenID Connect (OIDC) with PKCE
- Login URL: `/api/auth/login` → redirects to Replit identity provider
- Callback: `/api/auth/callback` → validates OIDC tokens, upserts user to DB, sets session cookie
- Logout: `/api/auth/logout` → clears session
- Current user: `/api/auth/me` → returns user JSON or `{ user: null }`
- Sessions stored in PostgreSQL (`sessions` table), TTL-managed
- Frontend: `AuthProvider` context (`/contexts/auth-context.tsx`) wraps the app and exposes `{ user, isAuthenticated, login, logout, isSaved, toggleSave }` via `useAppAuth()` hook
- Sign In button in nav does NOT say "Replit" — generic "Sign In" label

---

## Analytics System

Anonymous event tracking via the `analytics_events` table:
- `page_view` — fired on each page visit
- `listing_view` — fired when listing detail loads (once per session)
- `search` — fired with filter/query params
- `tow_check` — fired when tow match is run
- `outfitter_session` — fired when Outfitter page loads

The Admin dashboard aggregates these events into metrics over selectable time windows (7d, 30d, 90d).

---

## Deployment Architecture

- **Single Replit deployment** serving both the Express API (port 8080) and the Vite-built React SPA
- Vite proxies `/api/*` to `http://localhost:8080` in development
- In production, the Express server statically serves the built React SPA
- Environment variables: `DATABASE_URL` (PostgreSQL), `ANTHROPIC_API_KEY` (Claude), `ADMIN_KEY` (admin route protection)
- Deployed at a `.replit.app` domain via Replit's deployment infrastructure

---

## Seed Data

The database is seeded with 550 RV listings spanning:
- All 7 RV types (Class A, B, C, Fifth Wheel, Travel Trailer, Toy Hauler, Popup Camper)
- Multiple makes: Tiffin, Winnebago, Grand Design, Airstream, Thor Motor Coach, Forest River, Keystone, Coachmen, etc.
- Price range: ~$8,000 (popup campers) to $600,000+ (luxury Class A diesel pushers)
- Years: 2018–2024
- Locations across the US (with concentration in Pacific Northwest: WA, OR)
- Deal scores distributed across all 5 tiers
- Realistic price histories, features lists, and dimensions
- Multiple real dealer records with ratings and review counts
- RV images served from `/rv-images/` directory with type-based filenames

---

## Image Strategy

RV images are served as root-relative paths from the `/rv-images/` static directory:
- Format: `/rv-images/{type}_{number}.png` (e.g., `/rv-images/class_a_13.png`)
- Types: class_a, class_b, class_c, fifth_wheel, travel_trailer, toy_hauler, popup_camper
- Multiple images per listing (1–3), stored as a JSON array in the `images` column
- Listing cards and detail pages display these images with proper aspect ratios

---

## Notable Engineering Decisions

1. **Deal Score computed server-side and stored**: The `deal_score` column is pre-computed and stored, but also re-computed at query time by `computeDealScore()` as a safety net — ensures consistency even if data changes.

2. **AI Outfitter profile extraction**: Rather than storing conversation state server-side, Claude is prompted to output a structured `<profile>` JSON block at the end of every message. The frontend parses this from the response and uses it to show profile completion % and trigger recommendations — stateless and resilient.

3. **AR with graceful degradation**: The `@google/model-viewer` component is loaded via dynamic import (not bundled eagerly). A WebGL capability check runs first — if WebGL isn't available, the fallback UI shows the RV's dimensions in text form. A React error boundary catches any model-viewer runtime crashes.

4. **Wouter instead of React Router**: Lightweight (~2KB) routing that works seamlessly with Vite's `BASE_URL` for path-based deployment.

5. **Vite proxy for API**: In development, all `/api/*` requests proxy to the Express server on port 8080. In production, they're served from the same process.

6. **QR code dimensions encoding**: When a user scans a listing's QR code, the `/ar` URL includes `?length=X&width=Y&height=Z&name=...` params so the AR viewer pre-loads that specific RV's real dimensions — not a generic size.

7. **Debounced search**: The browse page search input has a 500ms debounce before firing the API query, preventing excessive requests while typing.

8. **Session-per-listing analytics**: Listing views are tracked only once per component mount (via `useRef(false)` guard), preventing duplicate events on re-renders.

---

## Current Feature Status

| Feature | Status | Notes |
|---|---|---|
| RV Inventory Browse | ✅ Live | 550 listings, full filter/sort |
| Deal Score / Price Analysis | ✅ Live | 5 tiers, price history chart |
| Listing Detail Pages | ✅ Live | Full specs, dealer info, contact |
| 3D Dimension Viewer | ✅ Live | Custom SVG isometric, on all listings with dimensions |
| AR Driveway Fit Checker | ✅ Live | WebXR/Quick Look via model-viewer, QR handoff |
| Driveway Fit Calculator | ✅ Live | L×W comparison in sidebar |
| Tow Match Checker | ✅ Live | On listing pages |
| AI Outfitter Chat | ✅ Live | Claude-powered, Golden Ticket methodology |
| User Accounts (Sign In) | ✅ Live | Replit Auth OIDC/PKCE |
| Save Listings | ✅ Live | Requires auth |
| Saved Searches | ✅ Live | Requires auth |
| Price Alerts | ✅ Live | Requires auth |
| Dealer Messaging | ✅ Live | Requires auth |
| Trip Planner | ✅ Live | Campground search + itinerary |
| Finance Calculator | ✅ Live | WA state taxes, monthly payment |
| Sell Your RV Form | ✅ Live | 3-step with VIN, mileage, photos |
| Owner Analytics Dashboard | ✅ Live | Admin-key protected |
| Terms & Privacy Pages | ✅ Live | Placeholder content, properly linked |
| AR GLB Models (actual RV shapes) | ⚠️ Pending | Currently uses placeholder geometry |
| Email notifications | ❌ Not built | |
| Dealer portal subscription | ❌ Not built | |
| Compare tool (side-by-side) | ❌ Not built | |
