import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { ListingCard } from "@/components/listing-card";
import { useGetListings, useGetSearchFilters } from "@workspace/api-client-react";
import { SlidersHorizontal, Search, X, Bookmark, ChevronDown, MapPin } from "lucide-react";
import { formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useAppAuth } from "@/contexts/auth-context";
import { useSearch } from "wouter";

function zipToState(zip: string): string | null {
  const n = parseInt(zip, 10);
  if (isNaN(n) || zip.length !== 5) return null;
  if (n >= 35000 && n <= 36999) return "AL";
  if (n >= 85000 && n <= 86599) return "AZ";
  if (n >= 71600 && n <= 72999) return "AR";
  if (n >= 90001 && n <= 96199) return "CA";
  if (n >= 80001 && n <= 81699) return "CO";
  if (n >= 6001  && n <= 6999)  return "CT";
  if (n >= 19700 && n <= 19999) return "DE";
  if (n >= 32004 && n <= 34997) return "FL";
  if (n >= 30001 && n <= 31999) return "GA";
  if (n >= 96701 && n <= 96898) return "HI";
  if (n >= 83200 && n <= 83876) return "ID";
  if (n >= 60001 && n <= 62999) return "IL";
  if (n >= 46001 && n <= 47997) return "IN";
  if (n >= 50001 && n <= 52809) return "IA";
  if (n >= 66002 && n <= 67954) return "KS";
  if (n >= 40003 && n <= 42788) return "KY";
  if (n >= 70001 && n <= 71497) return "LA";
  if (n >= 3901  && n <= 4992)  return "ME";
  if (n >= 20601 && n <= 21930) return "MD";
  if (n >= 1001  && n <= 2791)  return "MA";
  if (n >= 48001 && n <= 49971) return "MI";
  if (n >= 55001 && n <= 56763) return "MN";
  if (n >= 38601 && n <= 39776) return "MS";
  if (n >= 63001 && n <= 65899) return "MO";
  if (n >= 59001 && n <= 59937) return "MT";
  if (n >= 68001 && n <= 69367) return "NE";
  if (n >= 88901 && n <= 89883) return "NV";
  if (n >= 3031  && n <= 3897)  return "NH";
  if (n >= 7001  && n <= 8989)  return "NJ";
  if (n >= 87001 && n <= 88441) return "NM";
  if (n >= 10001 && n <= 14975) return "NY";
  if (n >= 27006 && n <= 28909) return "NC";
  if (n >= 58001 && n <= 58856) return "ND";
  if (n >= 43001 && n <= 45999) return "OH";
  if (n >= 73001 && n <= 74966) return "OK";
  if (n >= 97001 && n <= 97920) return "OR";
  if (n >= 15001 && n <= 19640) return "PA";
  if (n >= 2801  && n <= 2940)  return "RI";
  if (n >= 29001 && n <= 29948) return "SC";
  if (n >= 57001 && n <= 57799) return "SD";
  if (n >= 37010 && n <= 38589) return "TN";
  if (n >= 75001 && n <= 79999) return "TX";
  if (n >= 84001 && n <= 84784) return "UT";
  if (n >= 5001  && n <= 5907)  return "VT";
  if (n >= 20101 && n <= 24658) return "VA";
  if (n >= 98001 && n <= 99403) return "WA";
  if (n >= 24701 && n <= 26886) return "WV";
  if (n >= 53001 && n <= 54990) return "WI";
  if (n >= 82001 && n <= 83128) return "WY";
  return null;
}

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
  const [zipInput, setZipInput] = useState("");
  const trackedRef = useRef(false);
  const { isAuthenticated, login } = useAppAuth();

  const prevQS = useRef(queryString);
  useEffect(() => {
    if (queryString !== prevQS.current) {
      prevQS.current = queryString;
      const parsed = parseQueryFilters(queryString);
      setFilters(parsed.search ? { ...parsed.filters, search: parsed.search } : parsed.filters);
      setSearch(parsed.search);
    }
  }, [queryString]);

  useEffect(() => {
    if (!trackedRef.current) {
      trackedRef.current = true;
      trackEvent("page_view", { metadata: { page: "browse" } });
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: search || undefined }));
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const hasFilters = Object.values(filters).some(v => v !== undefined);
    if (hasFilters) trackEvent("search", { metadata: filters });
  }, [filters]);

  const { data: listingsData, isLoading } = useGetListings(filters);
  const { data: filterOptions } = useGetSearchFilters();

  const handleFilterChange = (key: string, value: string | number | null) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value,
    }));
  };

  const hasActiveFilters = Object.values(filters).some(v => v !== undefined);

  const Sidebar = () => (
    <div className="space-y-8">
      {/* Header (mobile only) */}
      <div className="flex items-center justify-between lg:hidden mb-2">
        <h3 className="font-display font-black text-xl text-[#004329]">Filters</h3>
        <button onClick={() => setShowMobileFilters(false)} className="p-2 rounded-full hover:bg-[#efeded]">
          <X className="w-5 h-5 text-[#404942]" />
        </button>
      </div>

      {/* RV Type */}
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
                  active
                    ? "bg-[#004329] text-white"
                    : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                {formatRvType(type)}
              </button>
            );
          })}
        </div>
      </div>

      {/* Deal Rating */}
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
                  active
                    ? "bg-[#004329] text-white"
                    : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${d.dot}`} />
                {d.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Condition */}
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
                  active
                    ? "bg-[#004329] text-white"
                    : "bg-[#f5f3f3] text-[#1b1c1c] hover:bg-[#e9e8e7]"
                }`}
              >
                {c}
              </button>
            );
          })}
        </div>
      </div>

      {/* Location */}
      <div>
        <div className="flex items-center gap-2 mb-4">
          <MapPin className="w-4 h-4 text-[#2a6a4a]" />
          <h4 className="font-black text-xs uppercase tracking-widest text-[#404942]">Location</h4>
        </div>
        <div className="relative">
          <input
            type="text"
            inputMode="numeric"
            maxLength={5}
            placeholder="Enter ZIP code"
            value={zipInput}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 5);
              setZipInput(val);
              if (val.length === 5) {
                const st = zipToState(val);
                setFilters(prev => ({ ...prev, state: st ?? undefined }));
              } else {
                setFilters(prev => ({ ...prev, state: undefined }));
              }
            }}
            className="w-full px-4 py-2.5 rounded-xl border-2 border-[#e3e2e2] bg-[#f5f3f3] text-sm font-semibold text-[#1b1c1c] placeholder:text-[#707972] focus:outline-none focus:border-[#2a6a4a] transition-colors"
          />
          {zipInput.length === 5 && (
            <div className={`mt-2 text-xs font-bold px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
              zipToState(zipInput)
                ? "bg-[#004329]/10 text-[#004329]"
                : "bg-amber-50 text-amber-700"
            }`}>
              <MapPin className="w-3 h-3" />
              {zipToState(zipInput)
                ? `Showing dealers in ${zipToState(zipInput)}`
                : "No dealers found near this ZIP"}
            </div>
          )}
        </div>
        {filterOptions?.states && filterOptions.states.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {filterOptions.states.filter(s => s !== "US").map(s => (
              <button
                key={s}
                onClick={() => {
                  setZipInput("");
                  handleFilterChange("state", s);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                  filters.state === s
                    ? "bg-[#004329] text-white"
                    : "bg-[#f5f3f3] text-[#404942] hover:bg-[#e9e8e7]"
                }`}
              >
                {s}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Reset */}
      {hasActiveFilters && (
        <button
          onClick={() => { setFilters({}); setSearch(""); setZipInput(""); setShowMobileFilters(false); }}
          className="w-full text-[#924c00] text-sm font-bold hover:text-[#6f3800] transition-colors pt-2"
        >
          Reset All Filters
        </button>
      )}

      {/* Mobile apply */}
      <div className="lg:hidden pt-2">
        <button
          onClick={() => setShowMobileFilters(false)}
          className="w-full bg-[#004329] text-white py-3.5 rounded-2xl font-bold"
        >
          Show {listingsData?.total ?? 0} Results
        </button>
      </div>
    </div>
  );

  return (
    <Layout>
      {/* Search Bar */}
      <div className="bg-white border-b border-[#e3e2e2] sticky top-20 z-40 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row gap-3 items-center">
          <div className="relative w-full sm:max-w-lg">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#707972]" />
            <input
              placeholder="Search make, model, or keywords…"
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
              className="flex items-center gap-2 px-4 py-3 rounded-2xl border-2 border-[#e3e2e2] bg-[#faf9f8] text-sm font-bold text-[#1b1c1c] hover:border-[#2a6a4a] transition-colors whitespace-nowrap"
            >
              <Bookmark className="w-4 h-4" />
              {saveSearchMsg || "Save Search"}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Filter Overlay */}
      {showMobileFilters && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setShowMobileFilters(false)} />
          <div className="absolute left-0 top-0 bottom-0 w-80 bg-white overflow-y-auto p-6 shadow-2xl">
            <Sidebar />
          </div>
        </div>
      )}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex gap-8 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-56 flex-shrink-0 sticky top-36">
          <Sidebar />
        </aside>

        {/* Grid */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-6">
            <h1 className="font-display font-black text-2xl text-[#1b1c1c] tracking-tight">
              <span className="text-[#004329]">{listingsData?.total ?? 0}</span> RVs Found
            </h1>
            {hasActiveFilters && (
              <button
                onClick={() => { setFilters({}); setSearch(""); }}
                className="text-sm text-[#924c00] font-bold hover:underline"
              >
                Clear filters
              </button>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="h-[420px] rounded-[1.5rem] bg-[#efeded] animate-pulse" />
              ))}
            </div>
          ) : listingsData?.listings?.length === 0 ? (
            <div className="text-center py-24 bg-white rounded-[2rem] border border-[#e3e2e2]">
              <Search className="w-12 h-12 text-[#bfc9c0] mx-auto mb-4" />
              <h3 className="text-xl font-bold text-[#1b1c1c] mb-2">No listings found</h3>
              <p className="text-[#707972] max-w-sm mx-auto text-sm">
                We couldn't find any RVs matching your filters. Try broadening your search.
              </p>
              <button
                onClick={() => { setFilters({}); setSearch(""); }}
                className="mt-6 px-6 py-3 rounded-2xl border-2 border-[#004329] text-[#004329] font-bold text-sm hover:bg-[#004329] hover:text-white transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 pb-12">
              {listingsData?.listings?.map(listing => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Save Search Dialog */}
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
