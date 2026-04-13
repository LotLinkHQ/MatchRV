# Part 9: End-to-End Workflow Summary

## Pipeline Flow Diagram

```
┌─────────────────────────────────────────────────────────────────────┐
│                    DAILY PIPELINE — 5:00 AM CT                      │
│                    Triggered by GitHub Actions cron                  │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
          ┌───────────────┼───────────────────────────┐
          │               │                           │
          ▼               ▼                           ▼
┌─────────────────┐ ┌─────────────────┐ ┌─────────────────────────┐
│  STAGE 1: API   │ │  STAGE 1: API   │ │  STAGE 1: API           │
│  COLLECTORS     │ │  COLLECTORS     │ │  COLLECTORS             │
│  (parallel)     │ │  (parallel)     │ │  (parallel)             │
│                 │ │                 │ │                         │
│ traffic_seo.py  │ │ paid_ads.py     │ │ news_reputation.py      │
│ ┌─SEMrush API   │ │ ┌─SEMrush API   │ │ ┌─NewsAPI               │
│ └─GSC API       │ │ └─Meta Ad Lib   │ │ ├─Google Places API     │
│                 │ │                 │ │ └─Social Searcher       │
│ content_        │ │ product_        │ │                         │
│ backlinks.py    │ │ features.py     │ │ inventory_signals.py    │
│ ┌─SEMrush API   │ │ └─Changedet.io  │ │ ┌─Playwright (RVTrader) │
│ └─Changedet.io  │ │    API          │ │ ├─Playwright (Autotrader)│
│                 │ │                 │ │ ├─BS4 (RVUniverse)      │
│                 │ │                 │ │ ├─BS4 (Camping World)   │
│                 │ │                 │ │ └─BS4 (Emerging)        │
└────────┬────────┘ └────────┬────────┘ └────────────┬────────────┘
         │                   │                       │
         │    Each outputs a JSON file               │
         │    conforming to the envelope schema       │
         │                   │                       │
         └───────────────────┼───────────────────────┘
                             │
                             ▼
              ┌──────────────────────────┐
              │  STAGE 2: AGGREGATION    │
              │  (serial)                │
              │                          │
              │  1. compute_deltas.py    │
              │     ├─ Fetch yesterday's │
              │     │  data from         │
              │     │  Supabase          │
              │     └─ Compute % change  │
              │        for each metric   │
              │                          │
              │  2. build_payload.py     │
              │     ├─ Merge 6 category  │
              │     │  JSON files        │
              │     ├─ Inject deltas     │
              │     ├─ Generate alerts   │
              │     │  (>5% threshold)   │
              │     └─ Output:           │
              │        daily_intelligence│
              │        _payload.json     │
              │                          │
              │  3. store_snapshot.py    │
              │     └─ Upsert today's   │
              │        data to Supabase  │
              │        for tomorrow's    │
              │        delta comparison  │
              └────────────┬─────────────┘
                           │
                           ▼
              ┌──────────────────────────┐
              │  STAGE 3: ANALYSIS       │
              │                          │
              │  claude_analysis.py      │
              │  ├─ Load payload JSON    │
              │  ├─ Wrap in             │
              │  │  <competitor_         │
              │  │   intelligence> tags   │
              │  ├─ Append analysis      │
              │  │  instructions         │
              │  ├─ Send to Claude API   │
              │  │  (claude-sonnet-4-6)  │
              │  └─ Save response as     │
              │     morning_briefing.md  │
              └────────────┬─────────────┘
                           │
                           ▼
              ┌──────────────────────────┐
              │  STAGE 4: DELIVERY       │
              │                          │
              │  deliver_report.py       │
              │  ├─ Post to Slack via    │
              │  │  webhook              │
              │  ├─ (Optional) Email     │
              │  │  via SendGrid/SES     │
              │  └─ Archive as GitHub    │
              │     Actions artifact     │
              └──────────────────────────┘
                           │
                           ▼
              ┌──────────────────────────┐
              │  ~5:20 AM CT             │
              │  Morning briefing ready  │
              │  in #competitive-intel   │
              │  Slack channel           │
              └──────────────────────────┘
```

---

## Step-by-Step Implementation Checklist

### Week 1: Foundation
- [ ] Create `pipeline/` directory structure (see below)
- [ ] Set up Supabase project + create database tables
- [ ] Register for SEMrush Pro account, get API key
- [ ] Set up Google Cloud project, enable APIs (Search Console, Places)
- [ ] Register for NewsAPI.org free account
- [ ] Deploy Changedetection.io via Docker on a VPS or local server
- [ ] Configure Changedetection.io watches for all 6 competitors

### Week 2: Collectors
- [ ] Implement `traffic_seo.py` collector (SEMrush + GSC)
- [ ] Implement `content_backlinks.py` collector (SEMrush + Changedetection)
- [ ] Implement `paid_ads.py` collector (SEMrush + Meta Ad Library)
- [ ] Implement `inventory_signals.py` collector (Playwright + BS4 scrapers)
- [ ] Implement `product_features.py` collector (Changedetection API)
- [ ] Implement `news_reputation.py` collector (NewsAPI + Google Places)
- [ ] Test each collector independently, verify JSON output matches schema

### Week 3: Pipeline Assembly
- [ ] Implement `compute_deltas.py` (Supabase fetch + delta calculation)
- [ ] Implement `build_payload.py` (merge + alert generation)
- [ ] Implement `store_snapshot.py` (Supabase upsert)
- [ ] Implement `claude_analysis.py` (Claude API integration)
- [ ] Implement `deliver_report.py` (Slack webhook)
- [ ] Set up GitHub Actions workflow with all secrets
- [ ] Run end-to-end manually via `workflow_dispatch`

### Week 4: Hardening
- [ ] Add weekly jobs (regional inventory, domain authority, full keyword set)
- [ ] Add monthly cleanup job (retention policy)
- [ ] Monitor for scraping failures, adjust selectors
- [ ] Tune alert thresholds based on first week of data
- [ ] Set up Meta Ad Library API access (app review can take a few days)

---

## Directory Structure

```
RVOutfitter/
├── pipeline/
│   ├── requirements.txt
│   ├── config.py                    # Competitor URLs, API endpoints, thresholds
│   ├── common/
│   │   ├── __init__.py
│   │   ├── envelope.py              # Common JSON envelope builder
│   │   ├── retry.py                 # Retry with backoff utility
│   │   ├── scraping.py              # User agent rotation, polite delay
│   │   └── storage.py               # Supabase client + helpers
│   ├── collectors/
│   │   ├── __init__.py
│   │   ├── traffic_seo.py           # SEMrush traffic + keyword data
│   │   ├── content_backlinks.py     # SEMrush backlinks + Changedetection
│   │   ├── paid_ads.py              # SEMrush PPC + Meta Ad Library
│   │   ├── inventory_signals.py     # Playwright/BS4 scraping
│   │   ├── product_features.py      # Changedetection API polling
│   │   └── news_reputation.py       # NewsAPI + Google Places + social
│   ├── aggregator/
│   │   ├── __init__.py
│   │   ├── compute_deltas.py        # Fetch yesterday, compute changes
│   │   ├── build_payload.py         # Merge categories, generate alerts
│   │   ├── store_snapshot.py        # Save to Supabase
│   │   ├── claude_analysis.py       # Claude API prompt + response
│   │   └── deliver_report.py        # Slack/email delivery
│   └── output/                      # Gitignored — runtime JSON artifacts
│       └── .gitkeep
├── .github/
│   └── workflows/
│       ├── competitor-pipeline.yml  # Daily pipeline
│       └── pipeline-cleanup.yml     # Monthly DB cleanup
└── docs/
    └── competitor-pipeline/         # This guide
        ├── 01-overview-and-tool-selection.md
        ├── 02-authentication-and-credentials.md
        ├── 03-web-scraping-implementation.md
        ├── 04-data-output-schema.md
        ├── 05-orchestration-and-scheduling.md
        ├── 06-data-storage.md
        ├── 07-update-frequency.md
        ├── 08-cost-breakdown.md
        └── 09-end-to-end-workflow.md
```

---

## `requirements.txt`

```
# API clients
requests>=2.31.0
anthropic>=0.49.0
supabase>=2.4.0
google-api-python-client>=2.120.0
google-auth>=2.28.0

# Web scraping
playwright>=1.42.0
beautifulsoup4>=4.12.3
lxml>=5.1.0
fake-useragent>=1.5.0

# Utilities
python-dotenv>=1.0.1
feedparser>=6.0.11       # For Google Alerts RSS parsing
```

---

## Quick-Start Command Sequence

```bash
# 1. Create the pipeline structure
cd /path/to/RVOutfitter
mkdir -p pipeline/{common,collectors,aggregator,output}
touch pipeline/{common,collectors,aggregator}/__init__.py
touch pipeline/output/.gitkeep

# 2. Install dependencies
pip install -r pipeline/requirements.txt
playwright install chromium

# 3. Set up environment
cp pipeline/.env.example pipeline/.env
# Edit .env with your actual API keys

# 4. Deploy Changedetection.io
docker run -d --name changedetection --restart always \
  -p 5000:5000 -v /opt/changedetection/data:/datastore \
  ghcr.io/dgtlmoon/changedetection.io:latest

# 5. Test a single collector
python pipeline/collectors/traffic_seo.py

# 6. Run the full pipeline locally
python pipeline/collectors/traffic_seo.py
python pipeline/collectors/content_backlinks.py
python pipeline/collectors/paid_ads.py
python pipeline/collectors/inventory_signals.py
python pipeline/collectors/product_features.py
python pipeline/collectors/news_reputation.py
python pipeline/aggregator/compute_deltas.py
python pipeline/aggregator/build_payload.py
python pipeline/aggregator/store_snapshot.py
python pipeline/aggregator/claude_analysis.py

# 7. Once working locally, push and let GitHub Actions take over
git add pipeline/ .github/workflows/
git commit -m "Add competitor intelligence pipeline"
git push origin your-branch
```

---

## Summary

This pipeline collects competitive intelligence from 10+ data sources, normalizes it into a consistent JSON schema, computes day-over-day deltas with significance flagging, and feeds the result into a Claude analysis prompt every morning. Total cost: **~$175/month**. Implementation time: **3-4 weeks** for one developer. Once running, the only maintenance is adjusting CSS selectors when competitor sites redesign (Changedetection.io will alert you when this happens).
