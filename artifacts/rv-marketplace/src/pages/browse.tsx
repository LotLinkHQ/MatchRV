import React, { useState, useEffect, useRef, useCallback } from "react";
import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { ListingCard } from "@/components/listing-card";
import { useGetListings, useGetSearchFilters } from "@workspace/api-client-react";
import { SlidersHorizontal, Search, X, Bookmark, ChevronDown, Loader2, Mail, Check } from "lucide-react";
import { formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useAppAuth } from "@/contexts/auth-context";
import { useSearch } from "wouter";
import { LocationSearch } from "@/components/location-search";
import type { Listing } from "@workspace/api-client-react/src/generated/api.schemas";

const BASE = import.meta.env.BASE_URL || "/";

const PAGE_SIZE = 24;

function parseQueryFilters(qs: string) {
  const params = new URLSearchParams(qs);
  const f: Record<string, any> = {};
  for (const [k, v] of params.entries()) {
    if (k === "q") continue;
    f[k] = v;
  }
  return { filters: f, search: params.get("q") || "" };
}

const DEAL_OPTIONS = [
  { val: "great_deal", label: "Great Deal", dot: "bg-emerald-500" },
  { val: "good_deal",  label: "Good Deal",  dot: "bg-green-400" },
];

export function Browse() {
  const queryString = useSearch();
  const [filters, setFilters] = useState<Record<string, any>>(() => {
    const parsed = parseQueryFilters(queryString);
    return parsed.search ? { ...parsed.filters, search: parsed.search } : parsed.filters;
  });
  const [search, setSearch] = useState(() => parseQueryFilters(queryString).search);
  const [showMobileFilters, setShowMobileFilters] = useState(false);
  const [saveSearchMsg, setSaveSearchMsg] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [searchName, setSearchName] = useState("");
  const [locationLabel, setLocationLabel] = useState("");
  const [offset, setOffset] = useState(0);
  const [allListings, setAllListings] = useState<Listing[]>([]);
  const trackedRef = useRef(false);
  const { isAuthenticated, login } = useAppAuth();

  // Mid-page email capture state
  const [captureEmail, setCaptureEmail] = useState("");
  const [captureSubmitted, setCaptureSubmitted] = useState(false);

  const prevQS = useRef(queryString);
  useEffect(() => {
    if (queryString !== prevQS.current) {
      prevQS.current = queryString;
      const parsed = parseQueryFilters(queryString);
      setFilters(parsed.search ? { ...parsed.filters, search: parsed.search } : parsed.filters);
      setSearch(parsed.search);
      setOffset(0);
      setAllListings([]);
    }
  }, [queryString]);

  useEffect(() => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackEvent("page_view", { metadata: { page: "browse" } });
    }
  }, []);

  useEffect(() => {
    const effectiveSearch = search || undefined;
    const timer = setTimeout(() => {
      setFilters(prev => {
        if (prev.search === effectiveSearch) return prev;
        return { ...prev, search: effectiveSearch };
      });
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  const prevFiltersRef = useRef(filters);
  useEffect(() => {
    if (prevFiltersRef.current === filters) return;
    prevFiltersRef.current = filters;
    const hasFilters = Object.values(filters).some(v => v !== undefined);
    if (hasFilters) trackEvent("search", { metadata: filters });
    setOffset(0);
    setAllListings([]);
  }, [filters]);

  const { data: listingsData, isLoading } = useGetListings({ ...filters, limit: String(PAGE_SIZE), offset: String(offset) });

  useEffect(() => {
    if (listingsData?.listings) {
      if (offset === 0) {
        setAllListings(listingsData.listings as Listing[]);
      } else {
        setAllListings(prev => [...prev, ...(listingsData.listings as Listing[])]);
      }
    }
  }, [listingsData?.listings, offset]);

  const { data: filterOptions } = useGetSearchFilters();

  const handleFilterChange = (key: string, value: string | number | null) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value,
    }));
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined);
  const total = listingsData?.total ?? 0;
  const showing = allListings.length;
  const hasMore = showing < total;

  const handleLoadMore = useCallback(() => {
    setOffset(prev => prev + PAGE_SIZE);
  }, []);

  const resetFilters = () => {
    setFilters({});
    setSearch("");
    setLocationLabel("");
    setOffset(0);
    setAllListings([]);
    setShowMobileFilters(false);
  };

  const Sidebar = () => (
    <div className="space-y-8">
      <div className="flex items-center justify-between lg:hidden mb-2">
        <h3 className="font-display font-black text-xl text-[#004329]">Filters</h3>
        <button onClick={() => setShowMobileFilters(false)} className="p-2 rounded-full hover:bg-[#efeded]">
          <X className="w-5 h-5 text-[#404942]" />
        </button>
      </div>

      <div>
        <div className="flex items-center gap-2 mb-3">
          <h4 className="font-black text-xs uppercase tracking-widest text-[#404942]">Location</h4>
        </div>
        <LocationSearch
          value={locationLabel}
          onSelect={(_city, state, label) => {
            setLocationLabel(label);
            setFilters(prev => ({ ...prev, state }));
          }}
          onClear={() => {
            setLocationLabel("");
            setFilters(prev => { const f = { ...prev }; delete f.state; return f; });
          }}
        />
      </div>

      <div>
        <div className="flex items-center gap-2 mb-4">
          <SlidersHorizontal className="w-4 h-4 text-[#2a6a4a]" />
          <h4 className="font-black text-xs uppercase tracking-widest text-[#404942]">RV Type</h4>
        </div>
        <div className="space-y-2">
          {filterOptions?.types?.map(type => {
            const active = filters.type === type;
            return (
              <button
                key={type}
                onClick={() => handleFilterChange("type", type)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                  active ? "bg-[#004329] text-white" : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                {formatRvType(type)}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h4 className="font-black text-xs uppercase tracking-widest text-[#404942] mb-4">Deal Rating</h4>
        <div className="space-y-2">
          {DEAL_OPTIONS.map(d => {
            const active = filters.dealScore === d.val;
            return (
              <button
                key={d.val}
                onClick={() => handleFilterChange("dealScore", d.val)}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-all ${
                  active ? "bg-[#004329] text-white" : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${d.dot}`} />
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <h4 className="font-black text-xs uppercase tracking-widest text-[#404942] mb-4">Condition</h4>
        <div className="flex gap-2">
          {["new", "used"].map(c => {
            const active = filters.condition === c;
            return (
              <button
                key={c}
                onClick={() => handleFilterChange("condition", c)}
                className={`flex-1 py-2.5 rounded-xl text-sm font-bold capitalize transition-all ${
                  active ? "bg-[#004329] text-white" : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {hasActiveFilters && (
        <button
          onClick={resetFilters}
          className="w-full text-[#924c00] text-sm font-bold hover:text-[#6f3800] transition-colors pt-2"
        >
          Reset All Filters
        </button>
      )}

      <div className="lg:hidden pt-2">
        <button
          onClick={() => setShowMobileFilters(false)}
          className="w-full bg-[#004329] text-white py-3.5 rounded-2xl font-bold"
        >
          Show {total.toLocaleString()} Results
        </button>
      </div>
    </div>
  );

  const activeType = filters.type as string | undefined;
  const activeCondition = filters.condition as string | undefined;
  const typeLabel = activeType ? formatRvType(activeType) : null;
  const conditionLabel = activeCondition
    ? activeCondition.charAt(0).toUpperCase() + activeCondition.slice(1)
    : null;

  let browseTitle = "Browse RVs for Sale";
  if (typeLabel && conditionLabel) {
    browseTitle = `${conditionLabel} ${typeLabel} RVs for Sale`;
  } else if (typeLabel) {
    browseTitle = `${typeLabel} RVs for Sale`;
  } else if (conditionLabel) {
    browseTitle = `${conditionLabel} RVs for Sale`;
  } else if (filters.search) {
    browseTitle = `"${filters.search}" RVs for Sale`;
  }

  let browseDescription = "Browse thousands of RVs for sale on MatchRV — filter by type, condition, price, and deal rating. AI-powered deal scoring helps you find the best value every time.";
  if (typeLabel) {
    browseDescription = `Shop ${typeLabel} RVs for sale on MatchRV. Compare prices, view deal scores, and connect with dealers. Filter by condition, location, and more.`;
  }

  const hasNoFilters = !activeType && !activeCondition && !filters.search && !filters.state && !filters.dealScore;
  const siteOrigin = typeof window !== "undefined"
    ? `${window.location.origin}${import.meta.env.BASE_URL}`
    : "https://matchrv.com/";

  const browseBreadcrumb = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": siteOrigin
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": browseTitle,
        "item": `${siteOrigin}browse`
      }
    ]
  };

  return (
    <Layout>
      <SEO
        title={browseTitle}
        description={browseDescription}
        canonical={hasNoFilters ? "https://matchrv.com/browse" : undefined}
        jsonLd={browseBreadcrumb}
      />
      <div className="bg-white border-b border-[#e3e2e2] sticky top-16 md:top-20 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 md:py-4 flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative w-full sm:max-w-lg">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#707972]" />
            <input
              placeholder="Search make, model, or keywords…"
              aria-label="Search listings"
              className="w-full pl-11 pr-4 py-3 rounded-2xl border-2 border-[#e3e2e2] bg-[#faf9f8] text-[#1b1c1c] placeholder:text-[#707972] focus:outline-none focus:border-[#2a6a4a] text-sm font-medium transition-colors"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={() => setShowMobileFilters(true)}
              className="lg:hidden flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-[#e3e2e2] bg-[#faf9f8] text-sm font-bold text-[#1b1c1c]"
            >
              <SlidersHorizontal className="w-4 h-4" /> Filters
              {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-[#924c00]" />}
            </button>

            <div className="relative">
              <select
                className="appearance-none pl-4 pr-10 py-3 rounded-2xl border-2 border-[#e3e2e2] bg-[#faf9f8] text-sm font-bold text-[#1b1c1c] focus:outline-none focus:border-[#2a6a4a] cursor-pointer"
                onChange={(e) => setFilters(prev => ({ ...prev, sort: e.target.value }))}
              >
                <option value="">Recommended</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
                <option value="newest">Newest First</option>
                <option value="best_deal">Best Deals First</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#707972] pointer-events-none" />
            </div>

            <button
              onClick={() => {
                if (!isAuthenticated) { login(); return; }
                if (saveSearchMsg) return;
                const defaultName = search || Object.entries(filters).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v}`).join(", ") || "All RVs";
                setSearchName(defaultName);
                setShowSaveDialog(true);
              }}
              className="hidden sm:flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-[#e3e2e2] bg-[#faf9f8] text-sm font-bold text-[#1b1c1c] hover:border-[#2a6a4a] transition-colors whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4" />
              {saveSearchMsg || "Save Search"}
            </button>
          </div>
        </div>
      </div>

      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowMobileFilters(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-80 bg-white overflow-y-auto p-6 shadow-2xl">
            <Sidebar />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex gap-8 items-start">
        <aside className="hidden lg:block w-56 flex-shrink-0 sticky top-36">
          <Sidebar />
        </aside>

        <div className="flex-1 min-w-0">
          {/* Results header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="font-display font-black text-xl md:text-2xl text-[#1b1c1c] tracking-tight">
                <span className="text-[#004329]">{total.toLocaleString()}</span> RVs Found
              </h1>
              <div className="flex items-center gap-2 mt-1">
                {!isLoading && showing > 0 && (
                  <p className="text-xs text-[#707972]">
                    Showing 1–{showing.toLocaleString()} of {total.toLocaleString()}
                  </p>
                )}
                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  Live inventory · updated every hour
                </span>
              </div>
            </div>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="text-sm text-[#924c00] font-bold hover:underline flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" /> Clear filters
              </button>
            )}
          </div>

          {isLoading && offset === 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-[420px] rounded-[1.5rem] bg-[#efeded] animate-pulse" />
              ))}
            </div>
          ) : allListings.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-[2rem] border border-[#e3e2e2]">
              <Search className="w-12 h-12 text-[#bfc9c0] mx-auto mb-4" />
              <h3 className="text-xl font-bold text-[#1b1c1c] mb-2">No listings found</h3>
              <p className="text-[#707972] max-w-sm mx-auto text-sm">
                We couldn't find any RVs matching your filters. Try broadening your search.
              </p>
              <button
                onClick={resetFilters}
                className="mt-6 px-6 py-3 rounded-2xl border-2 border-[#004329] text-[#004329] font-bold text-sm hover:bg-[#004329] hover:text-white transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {allListings.map((listing, idx) => (
                  <React.Fragment key={listing.id}>
                    <ListingCard listing={listing} />
                    {/* Mid-page email capture after listing index 11 (between rows 12 and 13) */}
                    {idx === 11 && !isAuthenticated && (
                      <div className="col-span-1 md:col-span-2 xl:col-span-3 my-2">
                        <div className="bg-gradient-to-r from-[#004329] to-[#1a5c3d] rounded-[1.5rem] p-6 md:p-8 flex flex-col md:flex-row items-center gap-6">
                          <div className="flex-1 text-center md:text-left">
                            <div className="text-[#aff1c8] text-xs font-black uppercase tracking-widest mb-1">Stay in the loop</div>
                            <h3 className="text-white font-display font-black text-xl md:text-2xl leading-tight">
                              Save your search + get new match alerts
                            </h3>
                            <p className="text-white/70 text-sm mt-1">New listings matching your criteria, delivered to your inbox.</p>
                          </div>
                          <div className="w-full md:w-auto md:min-w-[320px]">
                            {captureSubmitted ? (
                              <div className="flex items-center justify-center gap-2 py-3 text-[#aff1c8] font-bold">
                                <Check className="w-5 h-5" /> You're on the list!
                              </div>
                            ) : (
                              <form
                                onSubmit={async (e) => {
                                  e.preventDefault();
                                  if (!captureEmail.trim()) return;
                                  try {
                                    const res = await fetch(`${BASE}api/price-alerts`, {
                                      method: "POST",
                                      headers: { "Content-Type": "application/json" },
                                      body: JSON.stringify({ email: captureEmail }),
                                    });
                                    if (!res.ok) throw new Error("Failed");
                                  } catch { return; }
                                  setCaptureSubmitted(true);
                                }}
                                className="flex gap-2"
                              >
                                <div className="relative flex-1">
                                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#707972]" />
                                  <input
                                    type="email"
                                    value={captureEmail}
                                    onChange={(e) => setCaptureEmail(e.target.value)}
                                    placeholder="your@email.com"
                                    required
                                    className="w-full pl-9 pr-3 py-3 rounded-xl text-sm bg-white text-[#1b1c1c] placeholder:text-[#707972] focus:outline-none focus:ring-2 focus:ring-[#aff1c8]"
                                  />
                                </div>
                                <button
                                  type="submit"
                                  className="px-5 py-3 rounded-xl bg-[#924c00] text-white font-bold text-sm hover:bg-[#6f3800] transition-colors whitespace-nowrap"
                                >
                                  Get Alerts
                                </button>
                              </form>
                            )}
                            <p className="text-[10px] text-white/40 mt-2 text-center">No spam. Unsubscribe anytime.</p>
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                ))}
                {/* Skeleton cards while loading more */}
                {isLoading && offset > 0 && [...Array(3)].map((_, i) => (
                  <div key={`skel-${i}`} className="h-[420px] rounded-[1.5rem] bg-[#efeded] animate-pulse" />
                ))}
              </div>

              {/* Load more / pagination */}
              {hasMore && (
                <div className="mt-12 flex flex-col items-center gap-4">
                  <p className="text-sm text-[#707972]">
                    Showing <strong className="text-[#1b1c1c]">{showing.toLocaleString()}</strong> of <strong className="text-[#1b1c1c]">{total.toLocaleString()}</strong> listings
                  </p>
                  <button
                    onClick={handleLoadMore}
                    disabled={isLoading}
                    className="flex items-center gap-2.5 px-10 py-4 rounded-2xl bg-[#004329] text-white font-bold text-sm hover:bg-[#1a5c3d] active:scale-95 transition-all disabled:opacity-60 shadow-lg shadow-[#004329]/20"
                  >
                    {isLoading ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Loading…</>
                    ) : (
                      <>Load More RVs</>
                    )}
                  </button>
                  <p className="text-xs text-[#707972]">{(total - showing).toLocaleString()} more listings available</p>
                </div>
              )}

              {!hasMore && showing > 0 && (
                <div className="mt-10 text-center text-sm text-[#707972]">
                  All {total.toLocaleString()} listings shown
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSaveDialog(false)}>
          <div className="bg-white rounded-[1.5rem] shadow-2xl max-w-md w-full p-8" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-black text-xl text-[#004329] mb-1">Save This Search</h3>
            <p className="text-sm text-[#707972] mb-5">Give your search a name so you can find it later.</p>
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="e.g. Class B Under $100k"
              className="w-full border-2 border-[#e3e2e2] rounded-xl px-4 py-3 text-sm font-medium bg-[#faf9f8] text-[#1b1c1c] focus:outline-none focus:border-[#2a6a4a] mb-5"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchName.trim()) {
                  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v != null));
                  fetch("/api/user/searches", {
                    method: "POST", credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: searchName.trim(), filters: activeFilters }),
                  }).then((r) => {
                    setShowSaveDialog(false);
                    setSaveSearchMsg(r.ok ? "Search saved!" : "Failed to save");
                    setTimeout(() => setSaveSearchMsg(""), 2500);
                  });
                }
              }}
            />
            <div className="flex gap-3">
              <button onClick={() => setShowSaveDialog(false)} className="flex-1 py-3 rounded-xl border-2 border-[#e3e2e2] text-[#1b1c1c] font-bold text-sm hover:bg-[#f5f3f3] transition-colors">
                Cancel
              </button>
              <button
                disabled={!searchName.trim()}
                onClick={() => {
                  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v != null));
                  fetch("/api/user/searches", {
                    method: "POST", credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: searchName.trim(), filters: activeFilters }),
                  }).then((r) => {
                    setShowSaveDialog(false);
                    setSaveSearchMsg(r.ok ? "Search saved!" : "Failed to save");
                    setTimeout(() => setSaveSearchMsg(""), 2500);
                  });
                }}
                className="flex-1 py-3 rounded-xl bg-[#004329] text-white font-bold text-sm hover:bg-[#1a5c3d] transition-colors disabled:opacity-40"
              >
                Save Search
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
