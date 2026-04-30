/**
 * MatchRV Scraper - Output Writer
 *
 * Writes scrape results to JSON and NDJSON files with source_meta envelope.
 */

import { mkdir, writeFile } from 'fs/promises';
import { resolve } from 'path';
import config from '../config.js';
import { domainSlug, log } from '../utils.js';

/**
 * Build the source_meta envelope for a scrape run.
 */
export function buildSourceMeta({ domain, crawlStart, listings, scraped, failed }) {
  return {
    dealer_domain: domain,
    crawl_start: crawlStart,
    crawl_end: new Date().toISOString(),
    total_listings_found: listings,
    total_detail_pages_scraped: scraped,
    failed_pages: failed,
    scraper_version: config.scraperVersion,
  };
}

/**
 * Write scrape results for one dealer to disk.
 *
 * @param {string} domain - Dealer domain
 * @param {object[]} records - Normalized RV records
 * @param {object} sourceMeta - Source metadata
 */
export async function writeResults(domain, records, sourceMeta) {
  await mkdir(config.outputDir, { recursive: true });

  const slug = domainSlug(domain);
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');

  // Full JSON output
  const jsonPath = resolve(config.outputDir, `${slug}_${timestamp}.json`);
  const envelope = {
    source_meta: sourceMeta,
    listings: records,
  };
  await writeFile(jsonPath, JSON.stringify(envelope, null, 2), 'utf-8');
  log.info(`JSON written: ${jsonPath} (${records.length} records)`);

  // NDJSON output (one record per line, useful for streaming ingestion)
  if (config.ndjson) {
    const ndjsonPath = resolve(config.outputDir, `${slug}_${timestamp}.ndjson`);
    const lines = records.map(r => JSON.stringify(r)).join('\n') + '\n';
    await writeFile(ndjsonPath, lines, 'utf-8');
    log.info(`NDJSON written: ${ndjsonPath}`);
  }

  return jsonPath;
}
