import { Layout } from "@/components/layout";
import { useAppAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui-elements";
import { Link } from "wouter";
import { Map, Plus, Calendar, MapPin, ChevronRight, Tent, Trash2, Route } from "lucide-react";
import { useState, useEffect } from "react";

interface Trip {
  id: number;
  name: string;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  status: string;
  stopCount: number;
  createdAt: string;
}

function formatDate(d: string | null) {
  if (!d) return null;
  const dt = new Date(d + "T12:00:00");
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function statusColor(status: string) {
  if (status === "active") return "bg-green-100 text-green-700";
  if (status === "completed") return "bg-muted text-muted-foreground";
  return "bg-primary/10 text-primary";
}

export function Trips() {
  const { isAuthenticated, login } = useAppAuth();
  const [trips, setTrips] = useState<Trip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showNew, setShowNew] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStart, setNewStart] = useState("");
  const [newEnd, setNewEnd] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) { setIsLoading(false); return; }
    fetch("/api/user/trips", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setTrips(d.trips || []))
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, [isAuthenticated]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const r = await fetch("/api/user/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: newName.trim(), startDate: newStart || null, endDate: newEnd || null }),
      });
      const d = await r.json();
      if (d.trip) {
        setTrips((prev) => [{ ...d.trip, stopCount: 0 }, ...prev]);
        setShowNew(false);
        setNewName(""); setNewStart(""); setNewEnd("");
      }
    } finally { setCreating(false); }
  }

  async function handleDelete(tripId: number) {
    if (!confirm("Delete this trip?")) return;
    await fetch(`/api/user/trips/${tripId}`, { method: "DELETE", credentials: "include" });
    setTrips((prev) => prev.filter((t) => t.id !== tripId));
  }

  if (!isAuthenticated) {
    return (
      <Layout>
        <div className="flex-1 flex flex-col items-center justify-center py-20 text-center px-4">
          <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center mb-6">
            <Route className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-3xl font-display font-bold mb-3">Plan Your RV Adventure</h2>
          <p className="text-muted-foreground mb-8 max-w-md text-lg">
            Sign in to build multi-stop itineraries from 50+ curated PNW campgrounds — with one-click booking links.
          </p>
          <Button onClick={login} size="lg">Sign In to Start Planning</Button>

          <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-3xl w-full text-left">
            {[
              { icon: Map, title: "50+ PNW Campgrounds", desc: "Curated spots across WA, OR, ID & MT with hookup details and booking links." },
              { icon: Calendar, title: "Build Itineraries", desc: "Drag-and-drop stops, set arrival dates, and track nights at each campground." },
              { icon: MapPin, title: "Book Directly", desc: "One-click links to Recreation.gov, Oregon State Parks, and private resorts." },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="bg-card border border-border rounded-xl p-5">
                <Icon className="w-8 h-8 text-primary mb-3" />
                <h3 className="font-semibold mb-1">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-display font-bold">My Trips</h1>
            <p className="text-muted-foreground mt-1">Plan your PNW RV adventures</p>
          </div>
          <Button onClick={() => setShowNew(true)} className="gap-2">
            <Plus className="w-4 h-4" /> New Trip
          </Button>
        </div>

        {showNew && (
          <form onSubmit={handleCreate} className="bg-card border border-primary/30 rounded-2xl p-6 mb-6 shadow-sm">
            <h3 className="font-semibold text-lg mb-4">Create a New Trip</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label className="block text-sm font-medium mb-1.5">Trip Name <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Olympic Peninsula Loop"
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Start Date</label>
                <input
                  type="date"
                  value={newStart}
                  onChange={(e) => setNewStart(e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">End Date</label>
                <input
                  type="date"
                  value={newEnd}
                  onChange={(e) => setNewEnd(e.target.value)}
                  className="w-full border border-border rounded-lg px-3 py-2 text-sm bg-background focus:outline-none focus:ring-2 focus:ring-primary/40"
                />
              </div>
            </div>
            <div className="flex gap-3 mt-4">
              <Button type="submit" disabled={creating || !newName.trim()}>
                {creating ? "Creating..." : "Create Trip"}
              </Button>
              <Button type="button" variant="ghost" onClick={() => { setShowNew(false); setNewName(""); }}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : trips.length === 0 ? (
          <div className="text-center py-20">
            <Tent className="w-14 h-14 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No trips yet</h3>
            <p className="text-muted-foreground mb-6">Create your first trip to start building a campground itinerary.</p>
            <Button onClick={() => setShowNew(true)} className="gap-2"><Plus className="w-4 h-4" /> Plan a Trip</Button>
          </div>
        ) : (
          <div className="space-y-4">
            {trips.map((trip) => (
              <div key={trip.id} className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-primary/40 hover:shadow-md transition-all">
                <Link href={`/trips/${trip.id}`}>
                  <div className="flex items-center justify-between p-5 cursor-pointer">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-semibold text-lg truncate">{trip.name}</h3>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize shrink-0 ${statusColor(trip.status)}`}>
                          {trip.status}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                        {(trip.startDate || trip.endDate) && (
                          <span className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            {formatDate(trip.startDate) || "TBD"}
                            {trip.endDate && trip.endDate !== trip.startDate && ` → ${formatDate(trip.endDate)}`}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />
                          {trip.stopCount} stop{trip.stopCount !== 1 ? "s" : ""}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(trip.id); }}
                        className="p-2 text-muted-foreground hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                        title="Delete trip"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                  </div>
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
