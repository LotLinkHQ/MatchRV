import { useState, useEffect, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Link } from "wouter";
import { MapPin, Store, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui-elements";

interface Dealer {
  id: number;
  name: string;
  city: string;
  state: string;
  rating: number;
  totalListings: number;
}

const STATE_NAMES: Record<string, string> = {
  WA: "Washington",
  OR: "Oregon",
  ID: "Idaho",
};

export function Dealers() {
  const [dealers, setDealers] = useState<Dealer[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/dealers")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load dealers");
        return r.json();
      })
      .then((data) => setDealers(data.dealers || []))
      .catch((err: Error) => setError(err.message))
      .finally(() => setIsLoading(false));
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, Dealer[]> = {};
    for (const d of dealers) {
      if (!map[d.state]) map[d.state] = [];
      map[d.state].push(d);
    }
    for (const state of Object.keys(map)) {
      map[state].sort((a, b) => a.name.localeCompare(b.name));
    }
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [dealers]);

  return (
    <Layout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Store className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold mb-3">Dealer Directory</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Browse all {dealers.length} dealers across the Pacific Northwest. Click any dealer to see their current inventory.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-destructive font-medium mb-2">Something went wrong</p>
            <p className="text-sm text-muted-foreground">{error}</p>
          </div>
        ) : (
          <div className="space-y-10">
            {grouped.map(([state, stateDealers]) => (
              <section key={state}>
                <h2 className="text-2xl font-display font-bold mb-4 flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-primary" />
                  {STATE_NAMES[state] || state}
                  <span className="text-sm font-normal text-muted-foreground ml-2">
                    ({stateDealers.length} dealer{stateDealers.length !== 1 ? "s" : ""})
                  </span>
                </h2>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {stateDealers.map((d) => (
                    <div key={d.id} className="bg-card border border-border rounded-xl p-5 hover:border-primary/50 transition-colors group">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors line-clamp-2">
                          {d.name}
                        </h3>
                      </div>
                      <p className="text-sm text-muted-foreground mb-3 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" /> {d.city}, {d.state}
                      </p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {d.totalListings} listing{d.totalListings !== 1 ? "s" : ""}
                        </span>
                        <Link href={`/browse?dealer=${encodeURIComponent(d.name)}`}>
                          <Button variant="ghost" size="sm" className="gap-1 text-xs h-7">
                            View Inventory <ArrowRight className="w-3 h-3" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
