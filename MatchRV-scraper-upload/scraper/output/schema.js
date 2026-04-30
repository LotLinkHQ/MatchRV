/**
 * MatchRV Scraper - RV Record Schema
 *
 * Defines the canonical shape of a scraped RV record and provides
 * normalization to ensure every output record is consistent.
 */

import { cleanString, parsePrice, parseInt10 } from '../utils.js';

/** Returns a blank RV record with all fields set to null or empty defaults. */
export function emptyRvRecord() {
  return {
    // Identity & sourcing
    dealer_name: null,
    dealer_domain: null,
    dealer_location: null,
    source_inventory_url: null,
    source_detail_url: null,
    scraped_at: null,
    last_seen_at: null,

    // Status
    inventory_status: 'unknown',  // available | sold | pending | unknown
    condition: 'unknown',         // new | used | unknown

    // Core vehicle info
    year: null,
    make: null,
    model: null,
    trim: null,
    title: null,
    stock_number: null,
    vin: null,

    // Classification
    rv_type: null,   // Class A, Class B, Class C, Fifth Wheel, Travel Trailer, Toy Hauler, Pop-Up, Truck Camper, etc.

    // Appearance
    exterior_color: null,
    interior_color: null,

    // Pricing
    price: null,
    sale_price: null,
    msrp: null,
    currency: 'USD',

    // Mechanical
    mileage: null,
    engine: null,
    fuel_type: null,
    transmission: null,
    drivetrain: null,

    // Dimensions & weight
    length: null,
    width: null,
    height: null,
    dry_weight: null,
    gvwr: null,
    hitch_weight: null,
    payload_capacity: null,

    // Living
    sleeps: null,
    slideouts: null,
    fresh_water_capacity: null,
    gray_water_capacity: null,
    black_water_capacity: null,
    fuel_capacity: null,
    propane_capacity: null,

    // Equipment
    axle_count: null,
    refrigerator_size: null,
    air_conditioner: null,
    awning: null,
    bunkhouse: null,
    toy_hauler: null,
    washer_dryer_prep: null,
    leveling_jacks: null,
    generator: null,

    // Text
    description: null,
    features: [],

    // Raw data
    specs: {},

    // Media
    image_urls: [],
    image_count: 0,
    primary_image: null,
    video_urls: [],
    brochure_url: null,
    floorplan: null,

    // Evidence & traceability
    raw_json_blobs: [],
    extraction_confidence: 'low',   // high | medium | low
    extraction_notes: [],
    field_sources: {},
  };
}

const VALID_CONDITIONS = new Set(['new', 'used']);
const VALID_STATUSES = new Set(['available', 'sold', 'pending']);
const VALID_CONFIDENCES = new Set(['high', 'medium', 'low']);

/**
 * Normalize a raw extracted record into canonical schema.
 * Cleans strings, parses numbers, validates enums, deduplicates arrays.
 */
export function normalizeRvRecord(raw) {
  const r = { ...emptyRvRecord() };

  // String fields
  r.dealer_name = cleanString(raw.dealer_name);
  r.dealer_domain = cleanString(raw.dealer_domain);
  r.dealer_location = cleanString(raw.dealer_location);
  r.source_inventory_url = cleanString(raw.source_inventory_url);
  r.source_detail_url = cleanString(raw.source_detail_url);
  r.scraped_at = raw.scraped_at || new Date().toISOString();
  r.last_seen_at = raw.last_seen_at || r.scraped_at;

  // Enums
  const cond = cleanString(raw.condition)?.toLowerCase();
  r.condition = VALID_CONDITIONS.has(cond) ? cond : 'unknown';

  const status = cleanString(raw.inventory_status)?.toLowerCase();
  r.inventory_status = VALID_STATUSES.has(status) ? status : 'unknown';

  // Vehicle identity
  r.year = parseInt10(raw.year);
  r.make = cleanString(raw.make);
  r.model = cleanString(raw.model);
  r.trim = cleanString(raw.trim);
  r.title = cleanString(raw.title);
  r.stock_number = cleanString(raw.stock_number);
  r.vin = cleanString(raw.vin)?.toUpperCase() || null;
  r.rv_type = cleanString(raw.rv_type);

  // Colors
  r.exterior_color = cleanString(raw.exterior_color);
  r.interior_color = cleanString(raw.interior_color);

  // Pricing
  r.price = parsePrice(raw.price);
  r.sale_price = parsePrice(raw.sale_price);
  r.msrp = parsePrice(raw.msrp);
  r.currency = cleanString(raw.currency) || 'USD';

  // Mechanical
  r.mileage = parseInt10(raw.mileage);
  r.engine = cleanString(raw.engine);
  r.fuel_type = cleanString(raw.fuel_type);
  r.transmission = cleanString(raw.transmission);
  r.drivetrain = cleanString(raw.drivetrain);

  // Dimensions
  r.length = cleanString(raw.length);
  r.width = cleanString(raw.width);
  r.height = cleanString(raw.height);
  r.dry_weight = parseInt10(raw.dry_weight);
  r.gvwr = parseInt10(raw.gvwr);
  r.hitch_weight = parseInt10(raw.hitch_weight);
  r.payload_capacity = parseInt10(raw.payload_capacity);

  // Living
  r.sleeps = parseInt10(raw.sleeps);
  r.slideouts = parseInt10(raw.slideouts);
  r.fresh_water_capacity = cleanString(raw.fresh_water_capacity);
  r.gray_water_capacity = cleanString(raw.gray_water_capacity);
  r.black_water_capacity = cleanString(raw.black_water_capacity);
  r.fuel_capacity = cleanString(raw.fuel_capacity);
  r.propane_capacity = cleanString(raw.propane_capacity);

  // Equipment (boolean or string)
  r.axle_count = parseInt10(raw.axle_count);
  r.refrigerator_size = cleanString(raw.refrigerator_size);
  r.air_conditioner = cleanString(raw.air_conditioner);
  r.awning = cleanString(raw.awning);
  r.bunkhouse = raw.bunkhouse ?? null;
  r.toy_hauler = raw.toy_hauler ?? null;
  r.washer_dryer_prep = raw.washer_dryer_prep ?? null;
  r.leveling_jacks = cleanString(raw.leveling_jacks);
  r.generator = cleanString(raw.generator);

  // Text
  r.description = cleanString(raw.description);
  r.features = Array.isArray(raw.features)
    ? [...new Set(raw.features.map(f => cleanString(f)).filter(Boolean))]
    : [];

  // Specs (raw key/value, pass through)
  r.specs = (raw.specs && typeof raw.specs === 'object') ? { ...raw.specs } : {};

  // Media
  r.image_urls = Array.isArray(raw.image_urls) ? [...new Set(raw.image_urls.filter(Boolean))] : [];
  r.image_count = r.image_urls.length;
  r.primary_image = r.image_urls[0] || null;
  r.video_urls = Array.isArray(raw.video_urls) ? [...new Set(raw.video_urls.filter(Boolean))] : [];
  r.brochure_url = cleanString(raw.brochure_url);
  r.floorplan = cleanString(raw.floorplan);

  // Evidence
  r.raw_json_blobs = Array.isArray(raw.raw_json_blobs) ? raw.raw_json_blobs : [];
  const conf = cleanString(raw.extraction_confidence)?.toLowerCase();
  r.extraction_confidence = VALID_CONFIDENCES.has(conf) ? conf : 'low';
  r.extraction_notes = Array.isArray(raw.extraction_notes) ? raw.extraction_notes : [];
  r.field_sources = (raw.field_sources && typeof raw.field_sources === 'object')
    ? { ...raw.field_sources }
    : {};

  return r;
}
