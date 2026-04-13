# Part 4: Data Output Structure & Claude Prompt Injection

## Design Principle

Every collector outputs a JSON object conforming to a **common envelope schema**. A final aggregation step merges all envelopes into a single `daily_intelligence_payload.json` which is injected into the Claude prompt as a structured system context block.

---

## Common Envelope Schema

Every collector must output this structure:

```json
{
  "meta": {
    "category": "string — one of: traffic_seo | content_backlinks | paid_advertising | product_features | inventory_signals | news_reputation",
    "source_tool": "string — e.g., semrush, playwright_scraper, changedetection, meta_ad_library",
    "collected_at": "ISO 8601 timestamp",
    "collection_status": "success | partial | failed",
    "errors": ["array of error strings, empty if success"]
  },
  "data": {
    // category-specific payload — see schemas below
  },
  "deltas": {
    // computed differences vs. yesterday's data — see delta section below
  }
}
```

---

## Category-Specific Data Schemas

### 1. Traffic & SEO Visibility

```json
{
  "meta": {
    "category": "traffic_seo",
    "source_tool": "semrush",
    "collected_at": "2026-04-13T06:00:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "competitors": {
      "rvtrader.com": {
        "organic_traffic_estimate": 1245000,
        "paid_traffic_estimate": 89000,
        "authority_score": 62,
        "organic_keywords_count": 87432,
        "top_keyword_movements": [
          {
            "keyword": "rvs for sale",
            "current_position": 2,
            "previous_position": 3,
            "search_volume": 135000,
            "direction": "up"
          },
          {
            "keyword": "used motorhomes for sale",
            "current_position": 5,
            "previous_position": 4,
            "search_volume": 49500,
            "direction": "down"
          }
        ]
      },
      "rvuniverse.com": { "...same structure..." },
      "autotrader.com/rvs": { "...same structure..." },
      "campingworld.com": { "...same structure..." },
      "facebook.com/marketplace": { "...same structure or null with note..." },
      "emerging": { "...same structure..." }
    }
  },
  "deltas": {
    "rvtrader.com": {
      "organic_traffic_change": +15000,
      "organic_traffic_change_pct": 1.2,
      "authority_score_change": 0,
      "significant_keyword_shifts": [
        {
          "keyword": "rvs for sale",
          "position_change": -1,
          "flag": "improved"
        }
      ]
    }
  }
}
```

### 2. Content & Backlink Activity

```json
{
  "meta": {
    "category": "content_backlinks",
    "source_tool": "semrush+changedetection",
    "collected_at": "2026-04-13T06:15:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "competitors": {
      "rvtrader.com": {
        "total_backlinks": 2340000,
        "referring_domains": 8900,
        "new_backlinks_24h": 145,
        "lost_backlinks_24h": 32,
        "notable_new_referring_domains": [
          {
            "domain": "outdoorlife.com",
            "authority_score": 72,
            "anchor_text": "best RV marketplace"
          }
        ],
        "onpage_changes_detected": [
          {
            "url": "https://www.rvtrader.com/",
            "element": "title",
            "old_value": "RV Trader - RVs for Sale",
            "new_value": "RV Trader - New & Used RVs for Sale | #1 RV Marketplace",
            "detected_at": "2026-04-12T22:30:00Z"
          }
        ]
      }
    }
  },
  "deltas": {
    "rvtrader.com": {
      "backlinks_net_change": 113,
      "referring_domains_change": 5,
      "has_onpage_seo_changes": true
    }
  }
}
```

### 3. Paid Advertising

```json
{
  "meta": {
    "category": "paid_advertising",
    "source_tool": "semrush+meta_ad_library",
    "collected_at": "2026-04-13T06:30:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "competitors": {
      "rvtrader.com": {
        "google_ads": {
          "estimated_monthly_spend": 85000,
          "active_ad_count": 42,
          "top_ads": [
            {
              "headline": "Find Your Perfect RV | RVTrader.com",
              "description": "Browse 150,000+ RVs. New & Used Motorhomes, Travel Trailers & More.",
              "target_keyword": "rvs for sale",
              "position": 1,
              "first_seen": "2026-03-01",
              "is_new": false
            }
          ]
        },
        "meta_ads": {
          "active_ad_count": 12,
          "ads": [
            {
              "ad_id": "123456789",
              "creative_summary": "Carousel ad — 4 RV images with pricing",
              "started_running": "2026-04-01",
              "platforms": ["facebook", "instagram"],
              "spend_range": "$100-$499",
              "is_new_since_yesterday": true
            }
          ]
        }
      }
    }
  },
  "deltas": {
    "rvtrader.com": {
      "new_google_ads": 3,
      "paused_google_ads": 1,
      "new_meta_ads": 2,
      "spend_trend": "increasing"
    }
  }
}
```

### 4. Product & Feature Changes

```json
{
  "meta": {
    "category": "product_features",
    "source_tool": "changedetection",
    "collected_at": "2026-04-13T06:45:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "competitors": {
      "rvtrader.com": {
        "changes_detected": [
          {
            "url": "https://www.rvtrader.com/sell",
            "change_type": "content",
            "summary": "New 'Instant Offer' section added to sell page",
            "diff_snippet": "+ <div class='instant-offer'>Get an instant cash offer for your RV</div>",
            "detected_at": "2026-04-12T18:00:00Z",
            "severity": "high"
          }
        ],
        "sitemap_new_paths": ["/instant-offer", "/rv-value-estimator"],
        "robots_txt_changes": false
      }
    }
  },
  "deltas": {
    "rvtrader.com": {
      "total_changes": 1,
      "high_severity_changes": 1
    }
  }
}
```

### 5. Inventory Signals

```json
{
  "meta": {
    "category": "inventory_signals",
    "source_tool": "playwright_scraper",
    "collected_at": "2026-04-13T07:00:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "competitors": {
      "rvtrader.com": {
        "total_listings": 148932,
        "by_type": {
          "class_a": 18200,
          "class_c": 22100,
          "travel_trailer": 54300,
          "fifth_wheel": 28400,
          "toy_hauler": 12500
        },
        "by_region": null
      },
      "rvuniverse.com": {
        "total_listings": 42300,
        "by_type": { "class_a": 5100, "class_c": 6800, "travel_trailer": 17200, "fifth_wheel": 8100, "toy_hauler": 3200 },
        "by_region": null
      },
      "autotrader.com/rvs": {
        "total_listings": 67500,
        "by_type": { "class_a": 8900, "travel_trailer": 28000, "class_c": 10200 },
        "by_region": null
      },
      "campingworld.com": {
        "total_listings": 28900,
        "by_type": { "class_a": 3200, "class_c": 4100, "travel_trailer": 11200, "fifth_wheel": 6300 },
        "by_region": null
      },
      "facebook_marketplace": {
        "total_listings": null,
        "note": "Manual entry — no automated collection available"
      },
      "emerging_platforms": {
        "rvusa": { "total_listings": 95000 },
        "rvngo": { "total_listings": 12000 }
      }
    }
  },
  "deltas": {
    "rvtrader.com": {
      "total_change": -1200,
      "total_change_pct": -0.8,
      "flag": "normal"
    },
    "campingworld.com": {
      "total_change": 3400,
      "total_change_pct": 13.3,
      "flag": "significant_increase"
    }
  }
}
```

### 6. News & Reputation

```json
{
  "meta": {
    "category": "news_reputation",
    "source_tool": "newsapi+google_places+scraper",
    "collected_at": "2026-04-13T07:15:00Z",
    "collection_status": "success",
    "errors": []
  },
  "data": {
    "news_mentions": [
      {
        "title": "Camping World Reports Q1 Revenue Growth",
        "source": "reuters.com",
        "url": "https://reuters.com/...",
        "published_at": "2026-04-12T14:00:00Z",
        "competitor": "campingworld.com",
        "sentiment": "positive"
      }
    ],
    "review_ratings": {
      "rvtrader.com": {
        "google_rating": 3.8,
        "google_review_count": 2340,
        "trustpilot_rating": 4.1,
        "trustpilot_review_count": 890
      },
      "campingworld.com": {
        "google_rating": 3.2,
        "google_review_count": 15600,
        "trustpilot_rating": 1.4,
        "trustpilot_review_count": 4200
      }
    },
    "social_spikes": [
      {
        "platform": "reddit",
        "competitor": "rvtrader.com",
        "mention_count_24h": 45,
        "typical_daily_avg": 12,
        "spike_factor": 3.75,
        "sample_url": "https://reddit.com/r/GoRVing/..."
      }
    ]
  },
  "deltas": {
    "campingworld.com": {
      "google_rating_change": -0.1,
      "flag": "rating_decline"
    }
  }
}
```

---

## Aggregated Daily Payload

The final aggregation step merges all six category files into one payload:

```json
{
  "pipeline_meta": {
    "generated_at": "2026-04-13T07:30:00Z",
    "pipeline_version": "1.0.0",
    "collection_date": "2026-04-13",
    "overall_status": "success",
    "categories_collected": 6,
    "categories_failed": 0
  },
  "intelligence": {
    "traffic_seo": { "...full category envelope..." },
    "content_backlinks": { "...full category envelope..." },
    "paid_advertising": { "...full category envelope..." },
    "product_features": { "...full category envelope..." },
    "inventory_signals": { "...full category envelope..." },
    "news_reputation": { "...full category envelope..." }
  },
  "alerts": [
    {
      "severity": "high",
      "category": "inventory_signals",
      "competitor": "campingworld.com",
      "message": "Camping World listings increased 13.3% overnight (+3,400 listings)"
    },
    {
      "severity": "medium",
      "category": "news_reputation",
      "competitor": "campingworld.com",
      "message": "Google rating dropped 0.1 points to 3.2"
    }
  ]
}
```

---

## Claude Prompt Injection Method

The daily payload is injected as a **user message with structured data** preceding the analysis request. This is preferred over system context because:
- User messages have no token-count restrictions beyond the context window
- The data can be clearly delineated with XML-style tags
- The Claude API treats user messages as primary context

**Prompt template (Python):**

```python
import json
import anthropic

def build_claude_prompt(payload_path: str) -> list:
    with open(payload_path, 'r') as f:
        payload = json.load(f)

    messages = [
        {
            "role": "user",
            "content": f"""<competitor_intelligence date="{payload['pipeline_meta']['collection_date']}">
{json.dumps(payload, indent=2)}
</competitor_intelligence>

You are an RV marketplace competitive intelligence analyst for RVOutfitter.
Analyze the above daily intelligence data and produce a morning briefing covering:

1. **Traffic & SEO**: Notable organic/paid traffic shifts. Any keyword position gains/losses worth acting on.
2. **Content & Backlinks**: New high-authority backlinks competitors gained. Any on-page SEO changes detected.
3. **Paid Advertising**: New ad campaigns launched, paused campaigns, spend trend signals.
4. **Product & Features**: Any UX, pricing, or feature changes detected on competitor sites.
5. **Inventory Signals**: Listing count trends per platform. Flag any shifts >5% as significant.
6. **News & Reputation**: Press coverage, review rating changes, social media spikes.

For each section, flag items with a warning marker where the delta exceeds normal thresholds.
Prioritize actionable insights over raw data recitation.
Close with 3 recommended actions for the RVOutfitter team today."""
        }
    ]

    return messages

def run_analysis(payload_path: str):
    client = anthropic.Anthropic()
    messages = build_claude_prompt(payload_path)

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=4096,
        messages=messages
    )

    return response.content[0].text
```

**Why this injection approach:**
- Wrapping in `<competitor_intelligence>` tags makes the data boundary explicit for Claude
- JSON format preserves structure — Claude parses it accurately
- The analysis prompt following the data provides clear instructions
- Using `claude-sonnet-4-6` for cost-effective daily analysis ($3/M input tokens vs. $15/M for Opus)
- The full payload typically runs 5K-15K tokens — well within limits
