# Part 2: Authentication & Credentials Setup

## Credentials Summary Table

| Service | Auth Method | Where to Get Credentials | Key Scopes / Permissions | Rate Limits |
|---------|-------------|--------------------------|--------------------------|-------------|
| SEMrush API | API Key (query param) | SEMrush dashboard → API → API Key | Included with Pro subscription | 10,000 API units/day on Pro |
| Google Search Console API | OAuth 2.0 / Service Account | Google Cloud Console → APIs → Search Console API | `https://www.googleapis.com/auth/webmasters.readonly` | 1,200 queries/min |
| Meta Ad Library API | User Access Token (OAuth 2.0) | Meta for Developers → Create App → Marketing API | `ads_read` | 200 calls/hour |
| Google Places API | API Key (query param) | Google Cloud Console → Credentials → API Key | Places API enabled, restrict to `place/details` | 1,000 free requests/day |
| NewsAPI.org | API Key (query param) | newsapi.org/register | N/A (key-based) | Free: 100 requests/day |
| Changedetection.io | Self-hosted (no auth needed) | github.com/dgtlmoon/changedetection.io | N/A | Self-managed |
| Google Alerts → RSS | No API (RSS feed URLs) | google.com/alerts → create alert → deliver to RSS | N/A | N/A |
| Moz Links API | API Key + Secret (Basic Auth) | moz.com/products/api → Access | N/A | Free: 10 queries/mo |
| Wayback Machine CDX API | No auth required | web.archive.org/cdx/search/cdx | N/A | Informal ~15 req/min |

---

## Detailed Setup Per Service

### SEMrush API

**Authentication method:** API key passed as a query parameter (`?key=YOUR_API_KEY`).

**Setup steps:**
1. Purchase SEMrush Pro plan ($139.95/mo) at semrush.com
2. Navigate to: Dashboard → Subscription Info → API Units
3. Your API key is displayed on the API dashboard page
4. Test connectivity:
```bash
curl "https://api.semrush.com/?type=domain_rank&key=YOUR_KEY&export_columns=Dn,Rk,Or,Ot,Oc,Ad,At,Ac&domain=rvtrader.com&database=us"
```

**Environment variable:**
```bash
export SEMRUSH_API_KEY="your_api_key_here"
```

**Rate limit handling:** SEMrush uses an API unit system. Each request costs 10-100 units depending on endpoint. Pro plan includes 10,000 units/day. A full pipeline run across 6 competitors with ~8 endpoint calls each ≈ 480-4,800 units/day — well within limits.

---

### Google Search Console API

**Authentication method:** OAuth 2.0 Service Account (recommended for automated pipelines).

**Setup steps:**
1. Go to console.cloud.google.com
2. Create a new project (or use existing): `rvoutfitter-pipeline`
3. Enable the "Google Search Console API" under APIs & Services → Library
4. Create a Service Account under APIs & Services → Credentials:
   - Name: `pipeline-service-account`
   - Role: none needed (GSC permissions are granted separately)
5. Create a JSON key file → download as `gsc-service-account.json`
6. In Google Search Console, add the service account email (e.g., `pipeline-service-account@rvoutfitter-pipeline.iam.gserviceaccount.com`) as a user with "Restricted" permission on your property
7. Store the JSON key file securely:
```bash
export GOOGLE_APPLICATION_CREDENTIALS="/path/to/gsc-service-account.json"
```

**Python authentication:**
```python
from google.oauth2 import service_account
from googleapiclient.discovery import build

SCOPES = ['https://www.googleapis.com/auth/webmasters.readonly']
credentials = service_account.Credentials.from_service_account_file(
    'gsc-service-account.json', scopes=SCOPES
)
service = build('searchconsole', 'v1', credentials=credentials)

# Example: query search analytics
response = service.searchanalytics().query(
    siteUrl='https://www.rvoutfitter.com',
    body={
        'startDate': '2026-04-06',
        'endDate': '2026-04-12',
        'dimensions': ['query'],
        'rowLimit': 25
    }
).execute()
```

---

### Meta Ad Library API

**Authentication method:** OAuth 2.0 User Access Token (long-lived).

**Setup steps:**
1. Go to developers.facebook.com → Create App → select "Business" type
2. Add the "Marketing API" product to your app
3. Under App Review, request `ads_read` permission (required for Ad Library API access)
4. Generate a long-lived User Access Token:
   - Graph API Explorer → select your app → add `ads_read` permission → Generate Token
   - Exchange for long-lived token (60-day expiry):
```bash
curl "https://graph.facebook.com/v19.0/oauth/access_token?grant_type=fb_exchange_token&client_id=YOUR_APP_ID&client_secret=YOUR_APP_SECRET&fb_exchange_token=SHORT_LIVED_TOKEN"
```
5. Set up a cron job to refresh the token before expiry (every 50 days).

**Environment variable:**
```bash
export META_AD_LIBRARY_TOKEN="your_long_lived_token"
```

**Rate limits:** 200 calls/hour per token. Pipeline needs ~6 calls/day (one per competitor) — no issue.

**Key competitor Facebook Page IDs to monitor:**
- RV Trader: look up via `GET /pages/search?q=RV%20Trader`
- Camping World: look up similarly
- Store these IDs in your config file

---

### Google Places API

**Authentication method:** API key (query parameter).

**Setup steps:**
1. In Google Cloud Console, enable "Places API" 
2. Under Credentials, create an API key
3. Restrict the key to "Places API" only (under API restrictions)
4. Restrict by IP address to your server's IP (under Application restrictions)

**Environment variable:**
```bash
export GOOGLE_PLACES_API_KEY="your_api_key"
```

**Finding Place IDs for competitors:**
```bash
# Find the place ID for "Camping World" (main HQ or a representative location)
curl "https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=Camping%20World%20RV&inputtype=textquery&fields=place_id&key=YOUR_KEY"
```

Then use the place ID to fetch reviews:
```bash
curl "https://maps.googleapis.com/maps/api/place/details/json?place_id=PLACE_ID&fields=rating,user_ratings_total,reviews&key=YOUR_KEY"
```

---

### NewsAPI.org

**Authentication method:** API key (query parameter or header).

**Setup steps:**
1. Register at newsapi.org/register (free)
2. Copy your API key from the dashboard

**Environment variable:**
```bash
export NEWSAPI_KEY="your_api_key"
```

**Example query:**
```bash
curl "https://newsapi.org/v2/everything?q=%22RV+Trader%22+OR+%22Camping+World%22+OR+%22RVUniverse%22&language=en&sortBy=publishedAt&apiKey=YOUR_KEY"
```

**Rate limits:** Free tier: 100 requests/day, results limited to past 30 days, no commercial use. For production, consider the paid tier or fall back to Google Alerts RSS.

---

### Changedetection.io (Self-Hosted)

**Authentication method:** None needed (self-hosted).

**Setup steps:**
```bash
# Docker deployment (recommended)
docker run -d \
  --name changedetection \
  --restart always \
  -p 5000:5000 \
  -v /opt/changedetection/data:/datastore \
  ghcr.io/dgtlmoon/changedetection.io:latest

# Access at http://your-server:5000
# Set a password in Settings → Security
```

**Configure watches via the REST API:**
```bash
# Add a new watch
curl -X POST http://localhost:5000/api/v1/watch \
  -H "Content-Type: application/json" \
  -H "x-api-key: YOUR_CHANGEDETECTION_API_KEY" \
  -d '{
    "url": "https://www.rvtrader.com/",
    "title": "RVTrader Homepage",
    "time_between_check": {"hours": 24},
    "css_filter": "title, meta[name=description], h1"
  }'
```

**API key:** Generated in the Changedetection UI under Settings → API.

---

### Credentials Storage Best Practice

Store all credentials in a `.env` file that is **never committed to git**:

```bash
# /home/user/RVOutfitter/pipeline/.env
SEMRUSH_API_KEY=xxxx
GOOGLE_APPLICATION_CREDENTIALS=/path/to/gsc-service-account.json
META_AD_LIBRARY_TOKEN=xxxx
GOOGLE_PLACES_API_KEY=xxxx
NEWSAPI_KEY=xxxx
CHANGEDETECTION_URL=http://localhost:5000
CHANGEDETECTION_API_KEY=xxxx
```

Ensure `.env` is in your `.gitignore`:
```
# .gitignore
pipeline/.env
*.json  # be careful — exclude credential JSONs but not config JSONs
gsc-service-account.json
```

In Python, load with `python-dotenv`:
```python
from dotenv import load_dotenv
import os

load_dotenv('pipeline/.env')
api_key = os.environ['SEMRUSH_API_KEY']
```
