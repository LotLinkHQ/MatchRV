# RV Competitor Intelligence Pipeline — Implementation Guide

## Part 1: Overview & Tool Selection

### Pipeline Purpose

This pipeline collects structured competitive intelligence about six RV marketplace competitors every morning and delivers it as a formatted payload to a Claude analysis prompt. The six competitors are:

1. **RVTrader.com** — largest dedicated RV marketplace
2. **RVUniverse.com** — secondary dedicated RV listing site
3. **RVs on Autotrader** — RV vertical within Autotrader's automotive marketplace
4. **Camping World** — dealer-centric listings from the largest US RV dealer network
5. **Facebook Marketplace (RV category)** — peer-to-peer and dealer listings on Meta's platform
6. **Emerging platforms** — newer entrants (e.g., RVnGO, Outdoorsy resale, RVUSA)

The pipeline covers six intelligence categories, each requiring different tools and collection strategies.

---

### 1. Traffic & SEO Visibility

**What we collect:** organic traffic estimates, paid traffic estimates, keyword ranking positions for target keywords, domain authority / domain rating changes.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **SEMrush API** (primary) | Organic/paid traffic, keyword positions, domain overview | Most complete single API for traffic + keyword + ad data. The `/analytics/v1/` endpoints provide domain-level traffic, keyword rankings, and paid search data in one platform. | Paid — Pro plan $139.95/mo covers 10K results/day via API |
| **SpyFu API** (fallback/supplement) | Historical keyword rankings, PPC history | Cheaper alternative at $39/mo. API gives keyword rank history and competitor PPC data. Less accurate traffic estimates than SEMrush but good for historical trends. | Paid — Basic $39/mo |
| **Google Search Console API** (own site only) | Your own site's actual organic performance | Free, first-party data — use for your own domain's real impressions/clicks/positions. Cannot see competitor data. | Free |
| **Moz Links API** (domain authority) | Domain Authority (DA) metric specifically | DA is a Moz-proprietary metric. If your downstream prompt references DA specifically, you need Moz. Otherwise SEMrush's Authority Score suffices. | Free tier: 10 queries/mo. Paid: $99/mo |

**Recommended approach:** Use SEMrush as primary. It covers organic traffic, paid traffic, and keyword rankings in one API. Supplement with Google Search Console for your own site's real data.

**Key SEMrush API endpoints:**
- `GET /analytics/v1/?type=domain_organic&domain={domain}` — organic keywords + traffic
- `GET /analytics/v1/?type=domain_adwords&domain={domain}` — paid search keywords
- `GET /analytics/v1/?type=domain_rank&domain={domain}` — domain overview (traffic, authority score, backlinks count)
- `GET /analytics/v1/?type=domain_organic_organic&domains={d1}|{d2}` — organic competitor comparison

---

### 2. Content & Backlink Activity

**What we collect:** new pages indexed by competitors, on-page SEO changes (title/meta/H1), new and lost backlinks.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **SEMrush API** | New/lost backlinks, new indexed pages | Backlinks endpoints are included in the same Pro plan. Covers new/lost backlinks with referring domain data. | Included in Pro plan |
| **Changedetection.io** (self-hosted) | On-page SEO change monitoring | Open-source, self-hostable. Monitors HTML changes on specific URLs (homepages, key landing pages). Can target CSS selectors for `<title>`, `<meta description>`, `<h1>`. | Free (self-hosted) |
| **Ahrefs API** (alternative) | Backlink data, new/lost referring domains | Ahrefs has arguably better backlink data than SEMrush but is more expensive and API access requires Starter plan ($29/mo) minimum. | Paid — Starter $29/mo but API calls limited |

**Recommended approach:** Use SEMrush backlink endpoints (already paying for it). Self-host Changedetection.io for on-page change detection — it's free and highly configurable.

**Key SEMrush backlink endpoints:**
- `GET /analytics/v1/?type=backlinks_overview&target={domain}` — backlink summary
- `GET /analytics/v1/?type=backlinks_refdomains&target={domain}` — referring domains list
- New/lost backlinks: use the `backlinks` type with `display_filter` for date ranges

**Changedetection.io monitoring targets (per competitor):**
- Homepage: `https://www.rvtrader.com/` — watch `<title>`, `<meta name="description">`, `<h1>`
- Search results page: `https://www.rvtrader.com/rvs/` — watch listing count elements
- Key landing pages: category pages for Class A, Class C, travel trailers

---

### 3. Paid Advertising Intelligence

**What we collect:** Google/Meta ad copy text, new/paused campaigns, spend estimate signals.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **SEMrush API** | Google Ads copy, ad position history, PPC keyword data | The `domain_adwords*` endpoints show active ad copies, target keywords, and estimated CPC/volume. | Included in Pro plan |
| **Meta Ad Library API** | Facebook/Instagram ad creatives | Official Meta API — only reliable way to see competitor Facebook ads. Shows active ad creatives, start dates, and spend ranges. | Free (requires Meta developer account) |
| **Google Ads Transparency Center** (scraping) | Google Display/Search ads verification | No official API. Scrape `adstransparency.google.com` for advertiser-level ad listings. | Free (scraping required) |

**Recommended approach:** SEMrush for Google paid search intelligence. Meta Ad Library API for Facebook/Instagram ads. Light scraping of Google Ads Transparency Center for display ad monitoring.

**Key SEMrush PPC endpoints:**
- `GET /analytics/v1/?type=domain_adwords&domain={domain}` — paid keywords
- `GET /analytics/v1/?type=domain_adwords_unique&domain={domain}` — unique ad copies

**Meta Ad Library API endpoint:**
- `GET /ads_archive?search_terms=RV&ad_reached_countries=US&ad_active_status=ACTIVE&publisher_platform=FACEBOOK&search_page_ids={page_id}`
- Requires `ads_read` permission scope

---

### 4. Product & Feature Changes

**What we collect:** UX updates on competitor sites, pricing model changes, new platform features.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **Changedetection.io** (self-hosted) | Visual and DOM change detection | Configure to monitor specific pages for structural changes. Can detect new navigation items, pricing page changes, new feature announcements. | Free (self-hosted) |
| **Wayback Machine CDX API** | Historical page snapshots for comparison | Free API to query archived snapshots. Useful for verifying when a change occurred. | Free |
| **Google Alerts → RSS** | News about competitor feature launches | Set up alerts for "RVTrader new feature", "Camping World website update", etc. Deliver as RSS feeds for automated parsing. | Free |

**Recommended approach:** Changedetection.io for real-time monitoring of competitor pricing pages, feature pages, and UI. Google Alerts RSS as a supplementary signal.

**Changedetection.io product monitoring targets:**
- Pricing/plans pages (if public): monitor for text changes
- Homepage hero sections: detect new feature promotions
- Footer/navigation: detect new section additions
- `/robots.txt` and `/sitemap.xml`: detect new URL patterns revealing features

---

### 5. Inventory Signals

**What we collect:** active listing counts per platform, trending RV types/brands/price ranges, regional distribution shifts.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **Playwright** (web scraping) | Scrape listing counts from competitor search pages | Needed for JS-rendered pages (RVTrader, Autotrader). Headless Chromium handles dynamic content. | Free (open-source) |
| **Requests + BeautifulSoup** (web scraping) | Scrape simpler/server-rendered pages | Faster and lighter than Playwright for pages that don't require JS rendering (some Camping World pages, RVUSA). | Free (open-source) |
| **Facebook Graph API** (limited) | Marketplace listing queries | Facebook Marketplace has no public API for listing counts. The Graph API's marketplace_listing edge is restricted. | N/A — see scraping notes |

**Recommended approach:** Playwright for all primary scraping targets (handles JS rendering uniformly). BeautifulSoup as fallback for server-rendered targets. See Part 3 for detailed scraping implementation.

---

### 6. News & Reputation

**What we collect:** press releases, review rating shifts (Google/Trustpilot/BBB), social media spikes.

| Tool | Role | Why This Tool | Tier |
|------|------|---------------|------|
| **Google Alerts → RSS** | Press mentions, news articles | Free, reliable, and specifically designed for this. Set up one alert per competitor brand name. | Free |
| **NewsAPI.org** | Structured news search with metadata | More structured than Google Alerts. Provides article title, description, source, publishedAt in JSON. | Free: 100 requests/day. Paid: $449/mo |
| **Google Places API** | Google review ratings and review count | Official API — `place/details` endpoint returns `rating` and `user_ratings_total`. | Free: sufficient quota for daily checks |
| **Trustpilot Business API** (scraping fallback) | Trustpilot rating monitoring | No free public API. Scrape the public business page for rating + review count. | Free (scraping) |
| **Social Searcher / Social Mention** | Social media mention spikes | Monitors Twitter/Reddit/forums for brand mentions. Free tier covers basic monitoring. | Free tier available |

**Recommended approach:** Google Alerts RSS (free, easy) + NewsAPI free tier for structured news. Google Places API for review ratings. Light scraping for Trustpilot/BBB. Social Searcher free tier for social monitoring.
