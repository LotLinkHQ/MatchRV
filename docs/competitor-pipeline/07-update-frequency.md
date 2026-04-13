# Part 7: Update Frequency by Data Source

## Frequency Matrix

| Data Category | Source Tool | Recommended Frequency | Reasoning |
|---------------|------------|----------------------|-----------|
| **Traffic & SEO** | SEMrush API | **Daily** | SEMrush updates its traffic and keyword databases daily. Organic traffic estimates shift meaningfully day-to-day during campaign launches or algorithm updates. |
| **Keyword rankings** | SEMrush API | **Daily** (top 20 keywords), **Weekly** (full keyword set) | Position tracking for head terms is volatile and worth daily monitoring. The long tail changes slowly — weekly is sufficient and saves API units. |
| **Domain authority / Authority Score** | SEMrush / Moz | **Weekly** | Authority metrics update slowly (based on backlink index refreshes). Daily checks waste API calls on unchanged data. |
| **New/lost backlinks** | SEMrush API | **Daily** | Backlink data refreshes daily in SEMrush. New high-authority links are an early signal of competitor content campaigns. |
| **On-page SEO changes** | Changedetection.io | **Every 12 hours** | Competitor sites can update title tags, meta descriptions, or H1s at any time. Twice-daily catches changes before the morning report. |
| **Paid search ads (Google)** | SEMrush API | **Daily** | Ad copy and active campaign data change frequently. Daily monitoring catches new campaigns within 24 hours. |
| **Meta/Facebook ads** | Meta Ad Library API | **Daily** | New ad creatives launch frequently. The Ad Library updates in near-real-time, but daily polling is sufficient for competitive intelligence. |
| **Product/feature changes** | Changedetection.io | **Every 12 hours** | Same reasoning as on-page SEO — detect changes before the morning report. |
| **Sitemap/robots.txt changes** | Changedetection.io | **Daily** | These change infrequently. Daily is sufficient. |
| **Inventory listing counts** | Playwright/BS4 scraping | **Daily** | Listing counts shift meaningfully day-to-day (new listings added, sold listings removed). Daily captures real trends without excessive scraping. |
| **Inventory regional breakdown** | Playwright/BS4 scraping | **Weekly** (Sundays) | Regional data requires 5x more page requests (one per region per competitor). Weekly reduces scraping load and regional shifts are slower-moving. |
| **News mentions** | NewsAPI + Google Alerts | **Daily** | News is inherently time-sensitive. Daily catch ensures the morning briefing has yesterday's coverage. |
| **Google review ratings** | Google Places API | **Daily** | Ratings change slowly, but review *count* can spike (indicating a reputation event). Daily monitoring catches spikes. |
| **Trustpilot/BBB ratings** | Web scraping | **Weekly** | These change slowly. Weekly avoids unnecessary scraping of review platforms. |
| **Social media spikes** | Social Searcher | **Daily** | Social spikes are ephemeral — daily monitoring catches them while they're still actionable. |

---

## Schedule Summary

```
DAILY (5:00 AM CT):
  ├── SEMrush: traffic, keywords (top 20), backlinks, paid ads
  ├── Meta Ad Library: competitor Facebook/Instagram ads
  ├── Playwright scrapers: inventory listing counts (all platforms)
  ├── Changedetection.io: poll for changes detected in last 24h
  ├── NewsAPI + Google Alerts RSS: news mentions
  ├── Google Places API: review ratings
  └── Social Searcher: social mention counts

TWICE DAILY (5:00 AM + 5:00 PM CT):
  └── Changedetection.io check cycle (runs on its own schedule,
      pipeline queries results at 5 AM)

WEEKLY (Sundays at 4:00 AM CT):
  ├── SEMrush: full keyword set (all tracked keywords, not just top 20)
  ├── SEMrush / Moz: domain authority / authority score
  ├── Playwright scrapers: inventory by region
  └── Trustpilot/BBB scraping: review ratings

MONTHLY:
  └── Database cleanup (retention policy enforcement)
```

---

## Why Not Real-Time?

Real-time monitoring sounds appealing but is impractical for this use case:

1. **Cost** — SEMrush API units and scraping infrastructure costs scale linearly with frequency
2. **Data freshness** — SEMrush's own data refreshes daily, so polling more often returns stale data
3. **Actionability** — the team reviews a morning briefing once per day; real-time data would pile up unread
4. **Bot detection** — frequent scraping increases the chance of IP blocks
5. **Signal-to-noise** — hourly inventory counts fluctuate randomly; daily averages are more meaningful

The exception is Changedetection.io, which runs on its own self-hosted schedule and costs nothing to poll frequently. Set it to 12-hour intervals for competitor pages.
