import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { ListingCard } from "@/components/listing-card";
import { Input, Button } from "@/components/ui-elements";
import { useGetListings, useGetSearchFilters } from "@workspace/api-client-react";
import { Filter, SlidersHorizontal, Search, X, Bookmark } from "lucide-react";
import { formatRvType } from "@/lib/utils";
import { trackEvent } from "@/lib/analytics";
import { useAppAuth } from "@/contexts/auth-context";
import { useSearch } from "wouter";

function parseQueryFilters(qs: string) {
  const params = new URLSearchParams(qs);
  const f: Record<string, any> = {};
  for (const [k, v] of params.entries()) {
    if (k === "q") continue;
    f[k] = v;
  }
  return { filters: f, search: params.get("q") || "" };
}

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

  // Apply search debounced
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters(prev => ({ ...prev, search: search || undefined }));
    }, 500);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const hasFilters = Object.values(filters).some(v => v !== undefined);
    if (hasFilters) {
      trackEvent("search", { metadata: filters });
    }
  }, [filters]);

  const { data: listingsData, isLoading: listingsLoading } = useGetListings(filters);
  const { data: filterOptions } = useGetSearchFilters();

  const handleFilterChange = (key: string, value: string | number | null) => {
    setFilters(prev => ({
      ...prev,
      [key]: prev[key] === value ? undefined : value // toggle off if same
    }));
  };

  return (
    <Layout>
      <div className="bg-card border-b border-border sticky top-20 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="relative w-full sm:max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="Search make, model, or keywords..." 
              className="pl-10 bg-background border-transparent focus-visible:border-primary"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex w-full sm:w-auto items-center gap-2">
            <Button 
              variant="outline" 
              className="w-full sm:w-auto lg:hidden"
              onClick={() => setShowMobileFilters(true)}
            >
              <Filter className="w-4 h-4 mr-2" /> Filters
            </Button>
            <select 
              className="h-11 rounded-lg border-2 border-border bg-background px-4 text-sm font-medium outline-none focus:border-primary w-full sm:w-auto"
              onChange={(e) => setFilters(prev => ({ ...prev, sort: e.target.value }))}
            >
              <option value="">Recommended</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="newest">Newest First</option>
              <option value="best_deal">Best Deals First</option>
            </select>
            <Button
              variant="outline"
              className="w-full sm:w-auto gap-1.5"
              onClick={() => {
                if (!isAuthenticated) { login(); return; }
                if (saveSearchMsg) return;
                const defaultName = search || Object.entries(filters).filter(([, v]) => v != null).map(([k, v]) => `${k}: ${v}`).join(", ") || "All RVs";
                setSearchName(defaultName);
                setShowSaveDialog(true);
              }}
            >
              <Bookmark className="w-4 h-4" />
              {saveSearchMsg || "Save Search"}
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex items-start gap-8">
        
        {/* Desktop Sidebar / Mobile Overlay */}
        <aside className={`
          fixed inset-0 z-50 bg-background sm:bg-transparent sm:static sm:z-auto sm:w-64 sm:flex-shrink-0
          transition-transform duration-300 overflow-y-auto sm:overflow-visible h-full sm:h-auto
          ${showMobileFilters ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'}
        `}>
          <div className="p-6 sm:p-0">
            <div className="flex items-center justify-between sm:hidden mb-6">
              <h3 className="font-display font-bold text-xl">Filters</h3>
              <button onClick={() => setShowMobileFilters(false)} className="p-2"><X className="w-6 h-6"/></button>
            </div>

            <div className="space-y-8">
              {/* RV Type Filter */}
              <div>
                <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4" /> RV Type
                </h4>
                <div className="space-y-2">
                  {filterOptions?.types?.map(type => (
                    <label key={type} className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${filters.type === type ? 'bg-primary border-primary' : 'border-muted-foreground/30 group-hover:border-primary'}`}>
                        {filters.type === type && <div className="w-2.5 h-2.5 bg-white rounded-sm" />}
                      </div>
                      <span className="text-sm font-medium text-foreground">{formatRvType(type)}</span>
                      <input 
                        type="checkbox" 
                        className="hidden" 
                        checked={filters.type === type}
                        onChange={() => handleFilterChange('type', type)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Deal Score Filter */}
              <div>
                <h4 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">Deal Rating</h4>
                <div className="space-y-2">
                  {[
                    { val: 'great_deal', label: 'Great Deal', color: 'bg-[hsl(var(--deal-great))]' },
                    { val: 'good_deal', label: 'Good Deal', color: 'bg-[hsl(var(--deal-good))]' },
                  ].map(score => (
                    <label key={score.val} className="flex items-center gap-3 cursor-pointer group">
                      <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-colors ${filters.dealScore === score.val ? 'border-primary bg-primary' : 'border-muted-foreground/30 group-hover:border-primary'}`}>
                        {filters.dealScore === score.val && <div className="w-2.5 h-2.5 bg-white rounded-sm" />}
                      </div>
                      <div className="flex items-center gap-2 text-sm font-medium">
                        <div className={`w-2.5 h-2.5 rounded-full ${score.color}`} />
                        {score.label}
                      </div>
                      <input 
                        type="checkbox" 
                        className="hidden" 
                        checked={filters.dealScore === score.val}
                        onChange={() => handleFilterChange('dealScore', score.val)}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Reset Filters */}
              {Object.keys(filters).length > 0 && (
                <Button 
                  variant="ghost" 
                  className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => {
                    setFilters({});
                    setSearch("");
                    setShowMobileFilters(false);
                  }}
                >
                  Reset All Filters
                </Button>
              )}

              <div className="sm:hidden pt-4 border-t border-border">
                <Button className="w-full" onClick={() => setShowMobileFilters(false)}>Show Results</Button>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 min-w-0 pb-20">
          <div className="mb-6 flex items-center justify-between">
            <h1 className="text-2xl font-display font-bold">
              {listingsData?.total || 0} RVs Found
            </h1>
          </div>

          {listingsLoading ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1,2,3,4,5,6].map(i => (
                <div key={i} className="h-[420px] rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : listingsData?.listings?.length === 0 ? (
            <div className="text-center py-20 bg-card rounded-2xl border border-border border-dashed">
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-50" />
              <h3 className="text-xl font-bold mb-2">No listings found</h3>
              <p className="text-muted-foreground max-w-md mx-auto">
                We couldn't find any RVs matching your current filters. Try broadening your search or resetting filters.
              </p>
              <Button variant="outline" className="mt-6" onClick={() => setFilters({})}>Reset Filters</Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
              {listingsData?.listings?.map(listing => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
      {showSaveDialog && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowSaveDialog(false)}>
          <div className="bg-card rounded-xl shadow-xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-semibold text-foreground mb-1">Save This Search</h3>
            <p className="text-sm text-muted-foreground mb-4">Give your search a name so you can find it later.</p>
            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="e.g. Class B Under $100k"
              className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary mb-4"
              autoFocus
              onKeyDown={(e) => {
                if (e.key === "Enter" && searchName.trim()) {
                  e.preventDefault();
                  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v != null));
                  fetch("/api/user/searches", {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: searchName.trim(), filters: activeFilters }),
                  }).then((r) => {
                    setShowSaveDialog(false);
                    setSaveSearchMsg(r.ok ? "Search saved!" : "Failed to save");
                    setTimeout(() => setSaveSearchMsg(""), 2000);
                  });
                }
              }}
            />
            <div className="flex gap-3 justify-end">
              <Button variant="outline" onClick={() => setShowSaveDialog(false)}>Cancel</Button>
              <Button
                disabled={!searchName.trim()}
                onClick={() => {
                  const activeFilters = Object.fromEntries(Object.entries(filters).filter(([, v]) => v != null));
                  fetch("/api/user/searches", {
                    method: "POST",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: searchName.trim(), filters: activeFilters }),
                  }).then((r) => {
                    setShowSaveDialog(false);
                    setSaveSearchMsg(r.ok ? "Search saved!" : "Failed to save");
                    setTimeout(() => setSaveSearchMsg(""), 2000);
                  });
                }}
              >
                Save Search
              </Button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
