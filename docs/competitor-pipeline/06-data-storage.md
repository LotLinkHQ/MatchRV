# Part 6: Data Storage

## Recommended Solution: Supabase (Free Tier)

**Why Supabase over alternatives:**

| Option | Verdict |
|--------|---------|
| **Supabase (PostgreSQL)** | Best balance: free tier includes 500MB storage + full SQL + REST API + built-in auth. Production-grade PostgreSQL under the hood. |
| SQLite | Simple but no remote access from GitHub Actions without a server. Good for local dev. |
| Google Sheets API | Tempting for small teams but fragile at scale, rate-limited, and hard to query for deltas. |
| S3/R2 object storage | Good for archiving raw JSON but requires a separate query layer for delta computation. Use as a supplement, not primary. |
| Raw JSON files in git | Simple for small datasets but repos bloat quickly and git isn't a database. |

---

## Database Schema

### Table: `daily_snapshots`

Stores the full daily payload for each collection date. Used for delta computation and historical trending.

```sql
CREATE TABLE daily_snapshots (
    id BIGSERIAL PRIMARY KEY,
    collection_date DATE NOT NULL UNIQUE,
    payload JSONB NOT NULL,
    overall_status TEXT NOT NULL DEFAULT 'success',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast date lookups
CREATE INDEX idx_snapshots_date ON daily_snapshots (collection_date DESC);
```

### Table: `category_data`

Stores per-category, per-competitor data for granular historical queries.

```sql
CREATE TABLE category_data (
    id BIGSERIAL PRIMARY KEY,
    collection_date DATE NOT NULL,
    category TEXT NOT NULL,  -- traffic_seo, content_backlinks, etc.
    competitor TEXT NOT NULL, -- rvtrader.com, campingworld.com, etc.
    data JSONB NOT NULL,
    deltas JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_category_date ON category_data (collection_date DESC);
CREATE INDEX idx_category_competitor ON category_data (category, competitor);
CREATE UNIQUE INDEX idx_category_unique ON category_data (collection_date, category, competitor);
```

### Table: `alerts`

Stores generated alerts for historical tracking and trend analysis.

```sql
CREATE TABLE alerts (
    id BIGSERIAL PRIMARY KEY,
    collection_date DATE NOT NULL,
    severity TEXT NOT NULL,  -- high, medium, low
    category TEXT NOT NULL,
    competitor TEXT NOT NULL,
    message TEXT NOT NULL,
    acknowledged BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_alerts_date ON alerts (collection_date DESC);
CREATE INDEX idx_alerts_severity ON alerts (severity);
```

---

## Storage Operations

### Storing Today's Snapshot (`store_snapshot.py`)

```python
import json
import os
from datetime import date
from supabase import create_client

supabase = create_client(
    os.environ['SUPABASE_URL'],
    os.environ['SUPABASE_KEY']
)

def store_daily_snapshot(payload: dict):
    """Store the full aggregated payload."""
    collection_date = payload['pipeline_meta']['collection_date']

    # Upsert the full snapshot
    supabase.table('daily_snapshots').upsert({
        'collection_date': collection_date,
        'payload': payload,
        'overall_status': payload['pipeline_meta']['overall_status']
    }, on_conflict='collection_date').execute()

    # Store per-category, per-competitor data for granular queries
    for category_key, category_envelope in payload['intelligence'].items():
        if 'data' not in category_envelope:
            continue
        competitors = category_envelope['data'].get('competitors', {})
        for competitor, comp_data in competitors.items():
            delta_data = category_envelope.get('deltas', {}).get(competitor, {})
            supabase.table('category_data').upsert({
                'collection_date': collection_date,
                'category': category_key,
                'competitor': competitor,
                'data': comp_data,
                'deltas': delta_data
            }, on_conflict='collection_date,category,competitor').execute()

    # Store alerts
    for alert in payload.get('alerts', []):
        supabase.table('alerts').insert({
            'collection_date': collection_date,
            'severity': alert['severity'],
            'category': alert['category'],
            'competitor': alert['competitor'],
            'message': alert['message']
        }).execute()
```

### Fetching Yesterday's Data for Delta Computation (`compute_deltas.py`)

```python
from datetime import date, timedelta

def get_yesterday_data(competitor: str, category: str) -> dict | None:
    """Fetch yesterday's data for a specific competitor and category."""
    yesterday = (date.today() - timedelta(days=1)).isoformat()

    result = supabase.table('category_data').select('data').eq(
        'collection_date', yesterday
    ).eq(
        'category', category
    ).eq(
        'competitor', competitor
    ).execute()

    if result.data:
        return result.data[0]['data']
    return None

def compute_delta(today_value, yesterday_value) -> dict:
    """Compute numeric delta with percentage change."""
    if yesterday_value is None or yesterday_value == 0:
        return {"change": None, "change_pct": None, "flag": "no_baseline"}

    change = today_value - yesterday_value
    change_pct = round((change / yesterday_value) * 100, 2)

    # Flag significant changes
    flag = "normal"
    if abs(change_pct) >= 10:
        flag = "significant_increase" if change > 0 else "significant_decrease"
    elif abs(change_pct) >= 5:
        flag = "moderate_increase" if change > 0 else "moderate_decrease"

    return {"change": change, "change_pct": change_pct, "flag": flag}
```

---

## Retention Policy

| Data Type | Retention | Reasoning |
|-----------|-----------|-----------|
| `daily_snapshots` (full payload) | **90 days** | Full payloads are large; 90 days covers quarterly trend analysis |
| `category_data` (granular) | **365 days** | Granular data is smaller; annual trends are valuable for seasonality |
| `alerts` | **365 days** | Lightweight rows; useful for pattern detection |
| GitHub Actions artifacts | **30-90 days** | Set in workflow YAML; raw collector outputs for debugging |

**Cleanup cron (run monthly):**
```sql
-- Delete full snapshots older than 90 days
DELETE FROM daily_snapshots WHERE collection_date < CURRENT_DATE - INTERVAL '90 days';

-- Delete granular data older than 365 days
DELETE FROM category_data WHERE collection_date < CURRENT_DATE - INTERVAL '365 days';

-- Delete alerts older than 365 days
DELETE FROM alerts WHERE collection_date < CURRENT_DATE - INTERVAL '365 days';
```

Or automate via a GitHub Actions monthly workflow:
```yaml
on:
  schedule:
    - cron: '0 0 1 * *'  # 1st of each month
```

---

## Supabase Free Tier Limits

| Resource | Free Tier Limit | Our Usage Estimate |
|----------|-----------------|-------------------|
| Database size | 500 MB | ~50 MB/year (JSON payloads ~150KB/day) |
| API requests | Unlimited | ~50 requests/day |
| Bandwidth | 5 GB/month | ~500 MB/month |
| Edge functions | 500K invocations | Not used |
| Auth | 50K monthly active users | Not used |

The free tier is more than sufficient for this pipeline. At ~150KB per daily payload and ~55MB/year of granular data, you won't approach the 500MB limit for years.
