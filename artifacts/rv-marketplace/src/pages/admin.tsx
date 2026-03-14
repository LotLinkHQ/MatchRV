import { useState, useEffect, useCallback } from "react";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Lock, Eye, Search, MessageSquare, Truck, Activity, TrendingUp, Users, RefreshCw, type LucideIcon } from "lucide-react";

const BASE = import.meta.env.BASE_URL || "/";

interface SummaryData {
  totalEvents: number;
  listingViews: number;
  searches: number;
  outfitterSessions: number;
  towChecks: number;
  pageViews: number;
  days: number;
}

interface DealerView {
  dealer_id: number;
  dealer_name: string;
  view_count: string;
  unique_visitors: string;
}

interface TopListing {
  listing_id: number;
  listing_title: string;
  dealer_name: string;
  view_count: string;
  unique_visitors: string;
}

interface RvTypeCount {
  rv_type: string;
  count: string;
}

interface StateCount {
  state: string;
  count: string;
}

interface BudgetEntry {
  range: string;
  count: number;
}

interface TowVehicle {
  make: string;
  model: string;
  count: string;
}

interface UseCaseEntry {
  use_case: string;
  count: string;
}

interface TimelineRow {
  date: string;
  count: string;
}

interface DashboardData {
  summary: SummaryData;
  dealers: { dealers: DealerView[] };
  topListings: { listings: TopListing[] };
  searchTrends: { types: RvTypeCount[]; states: StateCount[] };
  towVehicles: { vehicles: TowVehicle[] };
  outfitter: { rvTypes: RvTypeCount[]; useCases: UseCaseEntry[] };
  timeline: { timeline: TimelineRow[] };
  budgets: { budgets: BudgetEntry[] };
}

function useAdminData(adminKey: string, days: number) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchAll = useCallback(async () => {
    if (!adminKey) return;
    setLoading(true);

    const headers = { "x-admin-key": adminKey };
    const qs = days === 0 ? "?days=0" : `?days=${days}`;

    try {
      const responses = await Promise.all([
        fetch(`${BASE}api/admin/analytics/summary${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/dealer-views${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/top-listings${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/search-trends${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/tow-vehicles${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/outfitter-insights${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/timeline${qs}`, { headers }),
        fetch(`${BASE}api/admin/analytics/budgets${qs}`, { headers }),
      ]);

      if (responses.some(r => !r.ok)) {
        setData(null);
        setLoading(false);
        return;
      }

      const [summary, dealers, topListings, searchTrends, towVehicles, outfitter, timeline, budgets] = await Promise.all(
        responses.map(r => r.json())
      );

      setData({ summary, dealers, topListings, searchTrends, towVehicles, outfitter, timeline, budgets } as DashboardData);
    } catch {
      setData(null);
    }
    setLoading(false);
  }, [adminKey, days]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  return { data, loading, refresh: fetchAll };
}

const COLORS = ["#6366f1", "#8b5cf6", "#a78bfa", "#c4b5fd", "#818cf8", "#4f46e5", "#7c3aed", "#a855f7", "#d946ef", "#ec4899"];

const TYPE_LABELS: Record<string, string> = {
  travel_trailer: "Travel Trailer",
  fifth_wheel: "Fifth Wheel",
  class_a: "Class A",
  class_b: "Class B",
  class_c: "Class C",
  toy_hauler: "Toy Hauler",
  popup_camper: "Pop-Up",
  truck_camper: "Truck Camper",
};

const TIME_RANGES: { label: string; value: number }[] = [
  { label: "7d", value: 7 },
  { label: "30d", value: 30 },
  { label: "All", value: 0 },
];

export function Admin() {
  const [adminKey, setAdminKey] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [keyInput, setKeyInput] = useState("");
  const [days, setDays] = useState(30);

  const { data, loading, refresh } = useAdminData(authenticated ? adminKey : "", days);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setAdminKey(keyInput);
    setAuthenticated(true);
  };

  if (!authenticated || !data) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mb-4">
              <Lock className="w-8 h-8 text-indigo-400" />
            </div>
            <h1 className="text-2xl font-bold text-white mb-1">OutfitterRV Analytics</h1>
            <p className="text-gray-400 text-sm">Private dashboard — owner access only</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
            <input
              type="password"
              value={keyInput}
              onChange={e => setKeyInput(e.target.value)}
              placeholder="Enter admin key"
              className="w-full h-12 px-4 rounded-xl bg-gray-900 border border-gray-800 text-white placeholder:text-gray-600 focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            <button type="submit" className="w-full h-12 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition">
              {loading ? "Verifying..." : "Access Dashboard"}
            </button>
          </form>
          {authenticated && !data && !loading && (
            <p className="text-red-400 text-sm text-center mt-4">Invalid key or no data available</p>
          )}
        </div>
      </div>
    );
  }

  const { summary, dealers, topListings, searchTrends, towVehicles, outfitter, timeline, budgets } = data;

  const searchTimeline = (timeline.timeline ?? []).map((row: TimelineRow) => ({
    date: new Date(row.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
    searches: Number(row.count),
  }));

  const typeData = (searchTrends.types ?? []).map((r: RvTypeCount) => ({
    name: TYPE_LABELS[r.rv_type] ?? r.rv_type,
    value: Number(r.count),
  }));

  const budgetData = (budgets.budgets ?? []).map((r: BudgetEntry) => ({
    range: r.range,
    count: Number(r.count),
  }));

  const timeLabel = days === 0 ? "All time" : `Last ${days} days`;

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      <header className="border-b border-gray-800 bg-gray-950/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold">OutfitterRV Analytics</h1>
            <p className="text-xs text-gray-500">Dealer intelligence dashboard</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex bg-gray-900 rounded-lg border border-gray-800 overflow-hidden text-sm">
              {TIME_RANGES.map(tr => (
                <button
                  key={tr.label}
                  className={`px-4 py-2 font-medium transition ${days === tr.value ? "bg-indigo-600 text-white" : "text-gray-400 hover:text-white"}`}
                  onClick={() => setDays(tr.value)}
                >
                  {tr.label}
                </button>
              ))}
            </div>
            <button onClick={refresh} className="p-2 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition">
              <RefreshCw className={`w-5 h-5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <StatCard icon={Activity} label="Total Events" value={summary.totalEvents} color="indigo" />
          <StatCard icon={Eye} label="Listing Views" value={summary.listingViews} color="blue" />
          <StatCard icon={Search} label="Searches" value={summary.searches} color="violet" />
          <StatCard icon={MessageSquare} label="AI Sessions" value={summary.outfitterSessions} color="purple" />
          <StatCard icon={Truck} label="Tow Checks" value={summary.towChecks} color="cyan" />
          <StatCard icon={Users} label="Page Views" value={summary.pageViews} color="emerald" />
        </div>

        <Panel title="Search Activity Timeline" subtitle={`Daily search counts — ${timeLabel}`} icon={TrendingUp}>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={searchTimeline} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: "12px", fontSize: 12 }} />
                <Line type="monotone" dataKey="searches" stroke="#a78bfa" strokeWidth={2} dot={false} name="Searches" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

          <Panel title="Views by Dealer" subtitle="Which dealers get the most buyer attention" icon={Eye}>
            <div className="h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={(dealers.dealers ?? []).slice(0, 10)} layout="vertical" margin={{ left: 100, right: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} />
                  <YAxis type="category" dataKey="dealer_name" tick={{ fontSize: 11, fill: "#d1d5db" }} width={100} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: "12px", fontSize: 12 }} />
                  <Bar dataKey="view_count" fill="#818cf8" radius={[0, 6, 6, 0]} name="Views" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Panel>

          <Panel title="Top Searched RV Types" subtitle="What buyers are looking for" icon={Search}>
            {typeData.length > 0 ? (
              <div className="h-[350px] flex items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={typeData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                      {typeData.map((_: { name: string; value: number }, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: "12px", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState message="No search data yet" />
            )}
          </Panel>

          <Panel title="Buyer Budget Distribution" subtitle="Combined budgets from searches and AI sessions" icon={TrendingUp}>
            {budgetData.length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={budgetData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="range" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: "12px", fontSize: 12 }} />
                    <Bar dataKey="count" fill="#a78bfa" radius={[6, 6, 0, 0]} name="Buyers" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState message="No budget data yet" />
            )}
          </Panel>

          <Panel title="Tow Vehicle Trends" subtitle="What vehicles buyers are driving" icon={Truck}>
            {(towVehicles.vehicles ?? []).length > 0 ? (
              <div className="space-y-3">
                {(towVehicles.vehicles ?? []).map((v: TowVehicle, i: number) => (
                  <div key={i} className="flex items-center justify-between bg-gray-900/50 rounded-lg px-4 py-3">
                    <span className="text-sm font-medium text-gray-200">{v.make} {v.model}</span>
                    <span className="text-sm font-bold text-indigo-400">{v.count} checks</span>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="No tow check data yet" />
            )}
          </Panel>

          <Panel title="AI Outfitter Insights" subtitle="What buyers tell the AI about their needs" icon={MessageSquare}>
            {(outfitter.rvTypes ?? []).length > 0 || (outfitter.useCases ?? []).length > 0 ? (
              <div className="space-y-6">
                {(outfitter.rvTypes ?? []).length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Preferred RV Types</h4>
                    <div className="flex flex-wrap gap-2">
                      {(outfitter.rvTypes ?? []).map((r: RvTypeCount, i: number) => (
                        <span key={i} className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 rounded-lg text-sm font-medium">
                          {TYPE_LABELS[r.rv_type] ?? r.rv_type} ({r.count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {(outfitter.useCases ?? []).length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">Use Cases</h4>
                    <div className="flex flex-wrap gap-2">
                      {(outfitter.useCases ?? []).map((r: UseCaseEntry, i: number) => (
                        <span key={i} className="px-3 py-1.5 bg-purple-500/10 border border-purple-500/20 text-purple-300 rounded-lg text-sm font-medium">
                          {r.use_case} ({r.count})
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <EmptyState message="No AI outfitter sessions yet" />
            )}
          </Panel>

          <Panel title="Most Viewed Listings" subtitle="Individual listings with the most buyer interest" icon={Eye}>
            {(topListings.listings ?? []).length > 0 ? (
              <div className="space-y-2">
                {(topListings.listings ?? []).slice(0, 10).map((l: TopListing, i: number) => (
                  <div key={i} className="flex items-center justify-between bg-gray-900/50 rounded-lg px-4 py-3">
                    <div className="min-w-0 flex-1 mr-4">
                      <div className="text-sm font-medium text-gray-200 truncate">{l.listing_title}</div>
                      <div className="text-xs text-gray-500">{l.dealer_name}</div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="text-sm font-bold text-indigo-400">{l.view_count} views</div>
                      <div className="text-xs text-gray-500">{l.unique_visitors} unique</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="No listing views yet" />
            )}
          </Panel>

          <Panel title="Geographic Demand" subtitle="States buyers are searching from" icon={Users}>
            {(searchTrends.states ?? []).length > 0 ? (
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={(searchTrends.states ?? []).map((r: StateCount) => ({ state: r.state, count: Number(r.count) }))}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
                    <XAxis dataKey="state" tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#6b7280" }} axisLine={false} />
                    <Tooltip contentStyle={{ background: "#111827", border: "1px solid #374151", borderRadius: "12px", fontSize: 12 }} />
                    <Bar dataKey="count" fill="#34d399" radius={[6, 6, 0, 0]} name="Searches" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState message="No geographic data yet" />
            )}
          </Panel>

        </div>
      </main>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: { icon: LucideIcon; label: string; value: number; color: string }) {
  const colorClasses: Record<string, string> = {
    indigo: "text-indigo-400 bg-indigo-500/10 border-indigo-500/20",
    blue: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    violet: "text-violet-400 bg-violet-500/10 border-violet-500/20",
    purple: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    cyan: "text-cyan-400 bg-cyan-500/10 border-cyan-500/20",
    emerald: "text-emerald-400 bg-emerald-500/10 border-emerald-500/20",
  };

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-xl p-4">
      <div className={`inline-flex items-center justify-center w-10 h-10 rounded-lg border mb-3 ${colorClasses[color]}`}>
        <Icon className="w-5 h-5" />
      </div>
      <div className="text-2xl font-bold text-white">{(value ?? 0).toLocaleString()}</div>
      <div className="text-xs text-gray-500 font-medium uppercase tracking-wider mt-1">{label}</div>
    </div>
  );
}

function Panel({ title, subtitle, icon: Icon, children }: { title: string; subtitle: string; icon: LucideIcon; children: React.ReactNode }) {
  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-bold text-white">{title}</h3>
          <p className="text-xs text-gray-500">{subtitle}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center h-[200px] text-gray-600 text-sm">
      {message} — data will appear as visitors use the site
    </div>
  );
}
