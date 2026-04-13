# Part 5: Orchestration & Scheduling

## Recommended Approach: GitHub Actions

For a small team already using GitHub, **GitHub Actions** is the best orchestration choice:

- **Zero infrastructure** — no servers to maintain for scheduling
- **Free tier** — 2,000 minutes/month on private repos (more than enough)
- **Built-in secrets management** — store API keys securely
- **Native retry logic** — built-in step retry support
- **Logs and notifications** — automatic failure alerts

**Alternatives considered:**
| Option | Verdict |
|--------|---------|
| Apache Airflow | Overkill — requires a dedicated server, complex setup. Use if pipeline grows to 50+ tasks. |
| n8n | Good visual workflow builder but adds hosting cost and another tool to maintain. |
| Cron + Python | Simple but no retry logic, no secrets management, requires a running server. |
| Prefect / Dagster | Modern alternatives to Airflow. Better DX but still require hosting. Consider at scale. |

---

## GitHub Actions Workflow

```yaml
# .github/workflows/competitor-pipeline.yml
name: Daily Competitor Intelligence Pipeline

on:
  schedule:
    # Run at 5:00 AM CT (11:00 UTC) every day
    # This gives time for all data to be ready before the 8 AM team standup
    - cron: '0 11 * * *'
  workflow_dispatch: # Allow manual trigger for testing

env:
  PYTHON_VERSION: '3.12'

jobs:
  # ============================================================
  # STAGE 1: API-based collectors (run in parallel)
  # These are fast, reliable, and independent of each other
  # ============================================================
  collect-traffic-seo:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt
      - name: Collect Traffic & SEO data
        env:
          SEMRUSH_API_KEY: ${{ secrets.SEMRUSH_API_KEY }}
        run: python pipeline/collectors/traffic_seo.py
        timeout-minutes: 10
      - name: Upload artifact
        uses: actions/upload-artifact@v4
        with:
          name: traffic-seo-data
          path: pipeline/output/traffic_seo.json
          retention-days: 30

  collect-content-backlinks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt
      - name: Collect Content & Backlinks data
        env:
          SEMRUSH_API_KEY: ${{ secrets.SEMRUSH_API_KEY }}
          CHANGEDETECTION_URL: ${{ secrets.CHANGEDETECTION_URL }}
          CHANGEDETECTION_API_KEY: ${{ secrets.CHANGEDETECTION_API_KEY }}
        run: python pipeline/collectors/content_backlinks.py
        timeout-minutes: 10
      - uses: actions/upload-artifact@v4
        with:
          name: content-backlinks-data
          path: pipeline/output/content_backlinks.json
          retention-days: 30

  collect-paid-ads:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt
      - name: Collect Paid Advertising data
        env:
          SEMRUSH_API_KEY: ${{ secrets.SEMRUSH_API_KEY }}
          META_AD_LIBRARY_TOKEN: ${{ secrets.META_AD_LIBRARY_TOKEN }}
        run: python pipeline/collectors/paid_ads.py
        timeout-minutes: 10
      - uses: actions/upload-artifact@v4
        with:
          name: paid-ads-data
          path: pipeline/output/paid_ads.json
          retention-days: 30

  collect-news-reputation:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt
      - name: Collect News & Reputation data
        env:
          NEWSAPI_KEY: ${{ secrets.NEWSAPI_KEY }}
          GOOGLE_PLACES_API_KEY: ${{ secrets.GOOGLE_PLACES_API_KEY }}
        run: python pipeline/collectors/news_reputation.py
        timeout-minutes: 10
      - uses: actions/upload-artifact@v4
        with:
          name: news-reputation-data
          path: pipeline/output/news_reputation.json
          retention-days: 30

  # ============================================================
  # STAGE 2: Scraping-based collectors (run in parallel, but
  # separate from API collectors since they need Playwright)
  # ============================================================
  collect-inventory:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt && playwright install chromium --with-deps
      - name: Collect Inventory Signals
        run: python pipeline/collectors/inventory_signals.py
        timeout-minutes: 20  # scraping takes longer
      - uses: actions/upload-artifact@v4
        with:
          name: inventory-data
          path: pipeline/output/inventory_signals.json
          retention-days: 30

  collect-product-changes:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt
      - name: Collect Product & Feature Changes
        env:
          CHANGEDETECTION_URL: ${{ secrets.CHANGEDETECTION_URL }}
          CHANGEDETECTION_API_KEY: ${{ secrets.CHANGEDETECTION_API_KEY }}
        run: python pipeline/collectors/product_features.py
        timeout-minutes: 10
      - uses: actions/upload-artifact@v4
        with:
          name: product-changes-data
          path: pipeline/output/product_features.json
          retention-days: 30

  # ============================================================
  # STAGE 3: Aggregate + analyze (runs after all collectors)
  # ============================================================
  aggregate-and-analyze:
    needs:
      - collect-traffic-seo
      - collect-content-backlinks
      - collect-paid-ads
      - collect-news-reputation
      - collect-inventory
      - collect-product-changes
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: ${{ env.PYTHON_VERSION }}
          cache: 'pip'
      - run: pip install -r pipeline/requirements.txt

      # Download all collector artifacts
      - uses: actions/download-artifact@v4
        with:
          path: pipeline/output/

      # Move files from subdirectories to output root
      - name: Flatten artifacts
        run: |
          for dir in pipeline/output/*/; do
            mv "$dir"*.json pipeline/output/ 2>/dev/null || true
          done

      # Compute deltas against yesterday's stored data
      - name: Compute deltas
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_KEY: ${{ secrets.SUPABASE_KEY }}
        run: python pipeline/aggregator/compute_deltas.py

      # Build the aggregated payload
      - name: Aggregate payload
        run: python pipeline/aggregator/build_payload.py

      # Store today's data for tomorrow's delta comparison
      - name: Store daily snapshot
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_KEY: ${{ secrets.SUPABASE_KEY }}
        run: python pipeline/aggregator/store_snapshot.py

      # Run Claude analysis
      - name: Generate Claude briefing
        env:
          ANTHROPIC_API_KEY: ${{ secrets.ANTHROPIC_API_KEY }}
        run: python pipeline/aggregator/claude_analysis.py

      # Deliver the report (e.g., Slack, email, or save as artifact)
      - name: Deliver report
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
        run: python pipeline/aggregator/deliver_report.py

      - uses: actions/upload-artifact@v4
        with:
          name: daily-report-${{ github.run_id }}
          path: |
            pipeline/output/daily_intelligence_payload.json
            pipeline/output/morning_briefing.md
          retention-days: 90
```

---

## Task Sequencing Diagram

```
5:00 AM CT — Pipeline triggered
    │
    ├── [PARALLEL] Stage 1 & 2 — All 6 collectors run simultaneously
    │   ├── traffic_seo.py ──────────── (~2 min, SEMrush API)
    │   ├── content_backlinks.py ────── (~3 min, SEMrush + Changedetection)
    │   ├── paid_ads.py ─────────────── (~3 min, SEMrush + Meta)
    │   ├── news_reputation.py ──────── (~2 min, NewsAPI + Google Places)
    │   ├── inventory_signals.py ────── (~8 min, Playwright scraping)
    │   └── product_features.py ─────── (~2 min, Changedetection API)
    │
    ├── [SERIAL] Stage 3 — After ALL collectors finish
    │   ├── compute_deltas.py ── Fetch yesterday's data, compute changes
    │   ├── build_payload.py ─── Merge all outputs into single payload
    │   ├── store_snapshot.py ── Save today's data for tomorrow
    │   ├── claude_analysis.py ─ Send payload to Claude, get briefing
    │   └── deliver_report.py ── Post to Slack / email
    │
    └── ~5:20 AM CT — Report delivered
        Team sees it before 8 AM standup
```

---

## Error Handling & Retry Logic

**Per-collector retries** (in each Python collector):

```python
import time
import logging

logger = logging.getLogger(__name__)

def retry_with_backoff(func, max_retries=3, base_delay=5):
    """Retry a function with exponential backoff."""
    for attempt in range(max_retries + 1):
        try:
            return func()
        except Exception as e:
            if attempt == max_retries:
                logger.error(f"Failed after {max_retries} retries: {e}")
                raise
            delay = base_delay * (2 ** attempt)
            logger.warning(f"Attempt {attempt + 1} failed: {e}. Retrying in {delay}s...")
            time.sleep(delay)
```

**GitHub Actions level retries:**
- The `timeout-minutes` on each step prevents hung scrapers from burning CI minutes
- If a collector job fails entirely, the `aggregate-and-analyze` job still runs (change `needs` to use `if: always()`) and handles missing data gracefully:

```yaml
  aggregate-and-analyze:
    needs: [collect-traffic-seo, collect-content-backlinks, collect-paid-ads,
            collect-news-reputation, collect-inventory, collect-product-changes]
    if: always()  # Run even if some collectors failed
```

**Partial failure handling in aggregator:**
```python
import os
import json

CATEGORIES = [
    'traffic_seo', 'content_backlinks', 'paid_ads',
    'news_reputation', 'inventory_signals', 'product_features'
]

def load_category(name):
    path = f'pipeline/output/{name}.json'
    if os.path.exists(path):
        with open(path) as f:
            return json.load(f)
    return {
        "meta": {
            "category": name,
            "collection_status": "failed",
            "errors": ["Collector output file not found"]
        },
        "data": {},
        "deltas": {}
    }
```

---

## Required GitHub Secrets

Add these in your repo under Settings → Secrets and variables → Actions:

| Secret Name | Value |
|-------------|-------|
| `SEMRUSH_API_KEY` | Your SEMrush API key |
| `META_AD_LIBRARY_TOKEN` | Long-lived Meta access token |
| `GOOGLE_PLACES_API_KEY` | Google Cloud API key |
| `NEWSAPI_KEY` | NewsAPI.org API key |
| `CHANGEDETECTION_URL` | URL of your Changedetection instance |
| `CHANGEDETECTION_API_KEY` | Changedetection API key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_KEY` | Supabase service role key |
| `ANTHROPIC_API_KEY` | Anthropic API key for Claude |
| `SLACK_WEBHOOK_URL` | Slack incoming webhook URL for report delivery |
