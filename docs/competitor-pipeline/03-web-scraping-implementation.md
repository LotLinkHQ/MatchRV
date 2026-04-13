# Part 3: Web Scraping Implementation for RV Inventory Signals

## Strategy Overview

For inventory listing counts, we scrape competitor search/results pages. Each competitor requires a slightly different approach based on how their pages render.

| Competitor | Rendering | Recommended Library | Notes |
|------------|-----------|---------------------|-------|
| RVTrader.com | JS-rendered (React) | **Playwright** | Listing counts load via AJAX; requires JS execution |
| RVUniverse.com | Server-rendered | **Requests + BeautifulSoup** | Counts are in initial HTML response |
| RVs on Autotrader | JS-rendered | **Playwright** | Similar to RVTrader; JS-dependent counts |
| Camping World | Mostly server-rendered | **Requests + BeautifulSoup** | Some pages need Playwright if behind dynamic filters |
| Facebook Marketplace | Heavy JS + auth wall | **Skip direct scraping** | Use Meta Ad Library API for ad data; marketplace counts not reliably scrapable |
| Emerging (RVUSA, etc.) | Server-rendered | **Requests + BeautifulSoup** | Simpler pages |

---

## Python Dependencies

```bash
pip install playwright beautifulsoup4 requests lxml fake-useragent
playwright install chromium
```

---

## Bot Detection Mitigation

Apply these practices across all scrapers:

```python
from fake_useragent import UserAgent
import random
import time

ua = UserAgent()

def get_headers():
    """Rotate user agent on each request."""
    return {
        'User-Agent': ua.random,
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Cache-Control': 'max-age=0',
    }

def polite_delay():
    """Random delay between 2-5 seconds between requests."""
    time.sleep(random.uniform(2.0, 5.0))
```

**Proxy recommendations for small teams:**
- Start **without** proxies — daily scraping of ~20-30 pages rarely triggers blocks
- If blocked, use a rotating residential proxy service:
  - **Bright Data** (formerly Luminati): pay-per-GB, ~$8/GB residential
  - **ScraperAPI** ($29/mo for 100K requests): wraps proxy + CAPTCHA solving
- For Playwright, configure proxy:
```python
browser = await playwright.chromium.launch(
    proxy={"server": "http://proxy.scraperapi.com:8001",
           "username": "scraperapi", "password": "YOUR_KEY"}
)
```

---

## Scraper 1: RVTrader.com (Playwright)

RVTrader uses client-side rendering. The total listing count and category breakdowns require JavaScript execution.

```python
import asyncio
import json
from datetime import datetime, timezone
from playwright.async_api import async_playwright

RVTRADER_URLS = {
    "all": "https://www.rvtrader.com/rvs/",
    "class_a": "https://www.rvtrader.com/Class-A/rvs-for-sale?type=Class%20A",
    "class_c": "https://www.rvtrader.com/Class-C/rvs-for-sale?type=Class%20C",
    "travel_trailer": "https://www.rvtrader.com/Travel-Trailer/rvs-for-sale?type=Travel%20Trailer",
    "fifth_wheel": "https://www.rvtrader.com/Fifth-Wheel/rvs-for-sale?type=Fifth%20Wheel",
    "toy_hauler": "https://www.rvtrader.com/Toy-Hauler/rvs-for-sale?type=Toy%20Hauler",
}

async def scrape_rvtrader():
    results = {
        "source": "rvtrader.com",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "categories": {}
    }

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent="Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                       "AppleWebKit/537.36 (KHTML, like Gecko) "
                       "Chrome/124.0.0.0 Safari/537.36",
            viewport={"width": 1920, "height": 1080}
        )

        for category, url in RVTRADER_URLS.items():
            page = await context.new_page()
            try:
                await page.goto(url, wait_until="networkidle", timeout=30000)

                # RVTrader shows count like "1 - 28 of 87,432 results"
                # Target the results count element
                count_el = await page.wait_for_selector(
                    '[class*="results-count"], [class*="totalCount"], '
                    '[data-testid*="count"]',
                    timeout=10000
                )
                count_text = await count_el.text_content()

                # Extract the total number from text like "87,432 results"
                import re
                numbers = re.findall(r'[\d,]+', count_text)
                total = int(numbers[-1].replace(',', '')) if numbers else 0

                results["categories"][category] = {
                    "listing_count": total,
                    "raw_text": count_text.strip()
                }
            except Exception as e:
                results["categories"][category] = {
                    "listing_count": None,
                    "error": str(e)
                }
            finally:
                await page.close()
                await asyncio.sleep(random.uniform(2.0, 4.0))

        await browser.close()

    return results
```

**Handling pagination:** We don't need to paginate — we only need the **total count** displayed on the first page of results. The count element shows the total regardless of page.

**Handling dynamic content:** `wait_until="networkidle"` ensures AJAX calls complete. The `wait_for_selector` with timeout handles cases where the element takes time to appear.

**Selector resilience:** Competitor sites redesign periodically. The selector uses multiple fallback patterns (`class*="results-count"` and `data-testid*="count"`). When a scraper breaks, Changedetection.io monitoring of the same page will alert you to the layout change.

---

## Scraper 2: RVUniverse.com (Requests + BeautifulSoup)

RVUniverse is server-rendered, making it simpler to scrape.

```python
import requests
from bs4 import BeautifulSoup
import re
from datetime import datetime, timezone

RVUNIVERSE_URLS = {
    "all": "https://www.rvuniverse.com/rvs-for-sale",
    "class_a": "https://www.rvuniverse.com/class-a-motorhomes-for-sale",
    "class_c": "https://www.rvuniverse.com/class-c-motorhomes-for-sale",
    "travel_trailer": "https://www.rvuniverse.com/travel-trailers-for-sale",
    "fifth_wheel": "https://www.rvuniverse.com/fifth-wheel-for-sale",
}

def scrape_rvuniverse():
    results = {
        "source": "rvuniverse.com",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "categories": {}
    }

    session = requests.Session()

    for category, url in RVUNIVERSE_URLS.items():
        try:
            resp = session.get(url, headers=get_headers(), timeout=15)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, 'lxml')

            # Look for result count in common patterns
            # e.g., "Showing 1-25 of 12,345 results" or "12,345 RVs for Sale"
            count_text = ""
            for selector in ['[class*="result-count"]', '[class*="total"]',
                             'h1', '[class*="listing-count"]']:
                el = soup.select_one(selector)
                if el:
                    text = el.get_text()
                    if re.search(r'[\d,]+', text):
                        count_text = text
                        break

            numbers = re.findall(r'[\d,]+', count_text)
            total = int(numbers[-1].replace(',', '')) if numbers else 0

            results["categories"][category] = {
                "listing_count": total,
                "raw_text": count_text.strip()
            }
        except Exception as e:
            results["categories"][category] = {
                "listing_count": None,
                "error": str(e)
            }

        polite_delay()

    return results
```

---

## Scraper 3: RVs on Autotrader (Playwright)

Autotrader is heavily JS-rendered and has more aggressive bot detection.

```python
AUTOTRADER_URLS = {
    "all": "https://www.autotrader.com/rvs-for-sale",
    "class_a": "https://www.autotrader.com/rvs-for-sale?vehicleStyleCodes=CLASS_A",
    "class_c": "https://www.autotrader.com/rvs-for-sale?vehicleStyleCodes=CLASS_C",
    "travel_trailer": "https://www.autotrader.com/rvs-for-sale?vehicleStyleCodes=TRAVEL_TRAILER",
}

async def scrape_autotrader():
    results = {
        "source": "autotrader.com/rvs",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "categories": {}
    }

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await browser.new_context(
            user_agent=ua.random,
            viewport={"width": 1920, "height": 1080}
        )

        for category, url in AUTOTRADER_URLS.items():
            page = await context.new_page()
            try:
                await page.goto(url, wait_until="networkidle", timeout=30000)

                # Autotrader typically shows "X Results" or "Showing X results"
                count_el = await page.wait_for_selector(
                    '[class*="results-text"], [data-cmp="resultsCount"]',
                    timeout=10000
                )
                count_text = await count_el.text_content()
                numbers = re.findall(r'[\d,]+', count_text)
                total = int(numbers[0].replace(',', '')) if numbers else 0

                results["categories"][category] = {
                    "listing_count": total,
                    "raw_text": count_text.strip()
                }
            except Exception as e:
                results["categories"][category] = {
                    "listing_count": None,
                    "error": str(e)
                }
            finally:
                await page.close()
                await asyncio.sleep(random.uniform(3.0, 6.0))  # longer delay for Autotrader

        await browser.close()

    return results
```

---

## Scraper 4: Camping World (Requests + BeautifulSoup)

```python
CAMPINGWORLD_URLS = {
    "all": "https://www.campingworld.com/rvs",
    "class_a": "https://www.campingworld.com/rvs/class-a-motorhomes",
    "class_c": "https://www.campingworld.com/rvs/class-c-motorhomes",
    "travel_trailer": "https://www.campingworld.com/rvs/travel-trailers",
    "fifth_wheel": "https://www.campingworld.com/rvs/fifth-wheels",
}

def scrape_campingworld():
    results = {
        "source": "campingworld.com",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "categories": {}
    }

    session = requests.Session()

    for category, url in CAMPINGWORLD_URLS.items():
        try:
            resp = session.get(url, headers=get_headers(), timeout=15)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, 'lxml')

            # Camping World shows counts like "1,234 RVs Found"
            count_text = ""
            for selector in ['[class*="product-count"]', '[class*="results"]',
                             '[class*="totalResults"]', 'h1']:
                el = soup.select_one(selector)
                if el and re.search(r'[\d,]+', el.get_text()):
                    count_text = el.get_text()
                    break

            numbers = re.findall(r'[\d,]+', count_text)
            total = int(numbers[0].replace(',', '')) if numbers else 0

            results["categories"][category] = {
                "listing_count": total,
                "raw_text": count_text.strip()
            }
        except Exception as e:
            results["categories"][category] = {
                "listing_count": None,
                "error": str(e)
            }

        polite_delay()

    return results
```

---

## Scraper 5: Facebook Marketplace

**Facebook Marketplace cannot be reliably scraped.** Meta actively blocks automated access and there is no public API for marketplace listing counts.

**Workaround options:**
1. **Manual weekly check** — a team member notes RV listing counts in your target regions weekly
2. **Meta Ad Library API** — captures *advertising* data, not marketplace listings
3. **Social listening** — monitor Facebook RV groups for inventory discussion trends

```python
def get_facebook_marketplace_stub():
    """Placeholder — Facebook Marketplace requires manual data entry."""
    return {
        "source": "facebook_marketplace",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "note": "Manual entry required — no reliable automated collection",
        "categories": {}
    }
```

---

## Scraper 6: Emerging Platforms (RVUSA, RVnGO)

```python
EMERGING_URLS = {
    "rvusa_all": "https://www.rvusa.com/rv-for-sale",
    "rvngo_all": "https://www.rvngo.com/rv-for-sale",
}

def scrape_emerging():
    results = {
        "source": "emerging_platforms",
        "collected_at": datetime.now(timezone.utc).isoformat(),
        "platforms": {}
    }

    session = requests.Session()

    for platform_key, url in EMERGING_URLS.items():
        try:
            resp = session.get(url, headers=get_headers(), timeout=15)
            resp.raise_for_status()
            soup = BeautifulSoup(resp.text, 'lxml')

            # Generic count extraction
            page_text = soup.get_text()
            # Look for patterns like "12,345 RVs" or "12,345 results"
            match = re.search(r'([\d,]+)\s*(?:RVs?|results?|listings?)', page_text, re.I)
            total = int(match.group(1).replace(',', '')) if match else 0

            results["platforms"][platform_key] = {
                "listing_count": total,
                "url": url
            }
        except Exception as e:
            results["platforms"][platform_key] = {
                "listing_count": None,
                "error": str(e)
            }

        polite_delay()

    return results
```

---

## Regional Breakdown Strategy

To get inventory counts by region, append location parameters to scraper URLs:

```python
REGIONS = {
    "southeast": {"state": "FL,GA,AL,SC,NC,TN"},
    "texas": {"state": "TX"},
    "midwest": {"state": "OH,IN,IL,MI,WI,MN,IA,MO"},
    "west": {"state": "CA,AZ,NV,CO,UT,OR,WA"},
    "northeast": {"state": "NY,PA,NJ,CT,MA,NH,ME,VT"},
}

# For RVTrader: append &state=FL,GA to the URL
# For Autotrader: append &zip=XXXXX&searchRadius=500
# For Camping World: use /rvs?state=florida
```

Run regional breakdowns weekly rather than daily (see Part 8: Update Frequency) to stay within rate limits and avoid excessive scraping.
