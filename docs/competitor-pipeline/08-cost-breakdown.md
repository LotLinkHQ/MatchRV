# Part 8: Cost Breakdown

## Monthly Cost Estimate (Small Team, <$500/month target)

| Service | Tier | Monthly Cost | What It Covers | Free Alternative |
|---------|------|-------------|----------------|------------------|
| **SEMrush** | Pro | **$139.95** | Traffic, keywords, backlinks, paid ads for all 6 competitors. Single tool covering 3 of 6 intelligence categories. | SpyFu Basic ($39/mo) covers ~60% of the same data with less accuracy. |
| **Anthropic API** (Claude) | Pay-per-use | **~$15-30** | Daily analysis prompt: ~10K input tokens + ~2K output tokens per day. At Sonnet pricing ($3/$15 per M tokens): ~$1/day. | N/A — core to the pipeline. Use Sonnet for cost efficiency. |
| **Supabase** | Free | **$0** | PostgreSQL storage for daily snapshots, granular data, alerts. 500MB free. | SQLite (local only, no remote access from CI). |
| **GitHub Actions** | Free (included) | **$0** | 2,000 min/month free on private repos. Pipeline uses ~20 min/day = ~600 min/month. | Any CI with free tier (GitLab CI, etc.). |
| **Changedetection.io** | Self-hosted | **$0-5** | Runs on a small VPS or existing server. Docker container uses <256MB RAM. | If no existing server, Oracle Cloud free tier ARM instance (free forever). |
| **Google Places API** | Free tier | **$0** | 6 place detail calls/day = ~180/month. Free credit covers this. | Manual Google Reviews checking. |
| **NewsAPI.org** | Free tier | **$0** | 100 requests/day. Pipeline uses ~3/day. | Google Alerts RSS (free, less structured). |
| **Meta Ad Library API** | Free | **$0** | No cost — free public API. | Manual Ad Library browsing. |
| **Google Search Console** | Free | **$0** | Own-site performance data. | N/A — only covers your own domain. |
| **Playwright** | Open source | **$0** | Runs in GitHub Actions. No separate cost. | Requests + BS4 (less capable for JS sites). |
| **Social Searcher** | Free tier | **$0** | 100 searches/day. Pipeline uses ~6/day. | Manual Twitter/Reddit search. |
| **VPS for Changedetection** | Budget VPS | **$0-5** | Only if you don't have existing infrastructure. Hetzner CX22: $4.35/mo. Oracle Cloud: free. | Run on a Raspberry Pi or existing server. |
| **Proxy service** (if needed) | Optional | **$0-29** | Only if scraping gets blocked. ScraperAPI starts at $29/mo. Most teams won't need this initially. | Rotate free user agents + polite delays. |

---

## Total Monthly Cost

| Scenario | Monthly Total |
|----------|--------------|
| **Minimum viable** (SEMrush + Claude API + free everything else) | **~$170** |
| **Recommended** (above + budget VPS for Changedetection) | **~$175** |
| **With proxy service** (if scraping gets blocked) | **~$204** |
| **Maximum** (all paid tiers, proxy, NewsAPI paid) | **~$450** |

---

## Cost Optimization Tips

1. **SEMrush is the biggest line item.** If budget is tight, consider:
   - SpyFu Basic ($39/mo) covers keyword rankings and PPC data but with less accuracy
   - SimilarWeb free tier provides rough traffic estimates (no API, manual export)
   - Using SEMrush's 7-day free trial to validate the pipeline before committing

2. **Claude API costs scale with payload size.** Keep the JSON payload concise:
   - Only include top 5 keyword movements per competitor, not all keywords
   - Summarize backlink data rather than listing every new link
   - Target 8K-12K input tokens for the daily prompt

3. **GitHub Actions minutes are generous.** At 20 min/day, you use 600 of 2,000 free minutes. If you add weekly jobs, you'll still be well under.

4. **Supabase free tier is overkill** for this use case. You could use SQLite stored as a GitHub artifact if you wanted zero external dependencies.

5. **Avoid paid proxy services** until you actually get blocked. Polite scraping (2-5s delays, user agent rotation) works for daily cadence.

---

## Budget Allocation Recommendation

For a team targeting $200/month:

```
SEMrush Pro ............ $139.95  (70%)
Claude API ............. $ 25.00  (12%)
VPS (Changedetection)... $  4.35  (2%)
Buffer for overages .... $ 30.70  (16%)
─────────────────────────────────
Total .................. $200.00
```

Everything else runs on free tiers. The buffer covers months where Claude API usage spikes (e.g., re-running failed analyses, ad-hoc queries against stored data).
