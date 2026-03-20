import { useEffect } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui-elements";
import { ListingCard } from "@/components/listing-card";
import { Compass, MessageSquare, ShieldCheck, TrendingDown, ArrowRight, MapPin, Home as HomeIcon, Route, Check } from "lucide-react";
import { useGetListings } from "@workspace/api-client-react";
import { trackEvent } from "@/lib/analytics";

export function Home() {
  const { data: featuredData, isLoading } = useGetListings({ limit: 4, sort: "featured" });

  useEffect(() => {
    trackEvent("page_view", { metadata: { page: "home" } });
  }, []);

  return (
    <Layout>
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 lg:pt-36 lg:pb-40 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src={`${import.meta.env.BASE_URL}images/hero-bg.png`}
            alt="RV parked by a mountain lake" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/95 via-background/80 to-background/20" />
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-2xl animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-6 border border-primary/20">
              <Compass className="w-4 h-4" />
              Meet Your RV Outfitter AI
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-display font-bold text-foreground leading-[1.1] mb-6">
              Find the perfect RV. <br/>
              <span className="text-primary">Know it's a fair deal.</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 text-balance max-w-xl leading-relaxed">
              We analyze thousands of listings to give you honest price ratings. Chat with our AI Outfitter to find the rig that matches your exact adventure needs.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Link href="/outfitter">
                <Button size="lg" className="w-full sm:w-auto gap-2 group text-base">
                  <MessageSquare className="w-5 h-5 group-hover:scale-110 transition-transform" />
                  Chat with Outfitter
                </Button>
              </Link>
              <Link href="/browse">
                <Button size="lg" variant="outline" className="w-full sm:w-auto bg-white/50 backdrop-blur text-base">
                  Browse All RVs
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Deal Score Explanation */}
      <section className="py-20 bg-card border-y border-border/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-display font-bold mb-4">Transparent Deal Ratings</h2>
            <p className="text-muted-foreground text-lg">We use real market data to score every listing, so you never overpay for your dream RV.</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            {[
              { label: "Great Deal", desc: "Significantly below market", color: "bg-[hsl(var(--deal-great))]" },
              { label: "Good Deal", desc: "Priced below market average", color: "bg-[hsl(var(--deal-good))]" },
              { label: "Fair Deal", desc: "Right at market value", color: "bg-[hsl(var(--deal-fair))]" },
              { label: "High Price", desc: "Slightly above market", color: "bg-[hsl(var(--deal-high))]" },
              { label: "Overpriced", desc: "Significantly above market", color: "bg-[hsl(var(--deal-overpriced))]" },
            ].map((score) => (
              <div 
                key={score.label}
                className="flex flex-col items-center text-center p-6 rounded-2xl bg-background border border-border/50 shadow-sm"
              >
                <div className={`w-12 h-12 rounded-full ${score.color} mb-4 shadow-inner flex items-center justify-center`}>
                  <TrendingDown className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-bold text-foreground mb-1">{score.label}</h4>
                <p className="text-xs text-muted-foreground">{score.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Featured Listings */}
      <section className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-display font-bold mb-2">Featured Deals</h2>
              <p className="text-muted-foreground">Hand-picked RVs priced to move quickly.</p>
            </div>
            <Link href="/browse" className="hidden sm:flex items-center gap-1 text-primary font-semibold hover:underline">
              View all inventory <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[1,2,3,4].map(i => (
                <div key={i} className="h-[400px] rounded-2xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredData?.listings?.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
          
          <div className="mt-8 text-center sm:hidden">
            <Link href="/browse">
              <Button variant="outline" className="w-full">View all inventory</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Trip Planning Feature Showcase */}
      <section className="py-24 bg-card border-y border-border/50 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-6 border border-primary/20">
                <Route className="w-4 h-4" />
                Trip Planner
              </div>
              <h2 className="text-4xl font-display font-bold mb-5 leading-tight">
                Plan your route<br />before you buy.
              </h2>
              <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                Build a full multi-stop itinerary, find hookup-compatible campgrounds nationwide, and share your trip — all before signing a single paper.
              </p>
              <ul className="space-y-3 mb-10">
                {[
                  "60+ curated PNW campgrounds with hookup details",
                  "Live National Park Service campground search",
                  "Drag-and-drop stop ordering with nights + notes",
                  "One-click share links for travel companions",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                    <Check className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/trips">
                <Button size="lg" className="gap-2">
                  <MapPin className="w-5 h-5" /> Start Planning a Trip
                </Button>
              </Link>
            </div>

            {/* Visual: mini trip card mockup */}
            <div className="relative">
              <div className="bg-background rounded-2xl border border-border shadow-2xl p-6 space-y-3">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="font-display font-bold text-lg">Olympic Peninsula Loop</div>
                    <div className="text-xs text-muted-foreground">4 stops · 8 nights</div>
                  </div>
                  <div className="bg-primary/10 text-primary text-xs font-bold px-3 py-1.5 rounded-full">In Progress</div>
                </div>
                {[
                  { name: "Kalaloch Campground", nights: 2, hookup: "dry", state: "WA" },
                  { name: "Sol Duc Hot Springs Resort", nights: 2, hookup: "full", state: "WA" },
                  { name: "Hoh Campground", nights: 2, hookup: "dry", state: "WA" },
                  { name: "Dosewallips State Park", nights: 2, hookup: "water_electric", state: "WA" },
                ].map((stop, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 border border-border/50">
                    <div className="w-7 h-7 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center flex-shrink-0">{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">{stop.name}</div>
                      <div className="text-xs text-muted-foreground">{stop.state} · {stop.nights} nights</div>
                    </div>
                    <div className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      stop.hookup === "full" ? "bg-green-100 text-green-700" :
                      stop.hookup === "water_electric" ? "bg-blue-100 text-blue-700" :
                      "bg-yellow-100 text-yellow-700"
                    }`}>
                      {stop.hookup === "full" ? "Full" : stop.hookup === "water_electric" ? "W+E" : "Dry"}
                    </div>
                  </div>
                ))}
              </div>
              <div className="absolute -bottom-4 -right-4 w-32 h-32 bg-primary/10 rounded-full blur-3xl" />
            </div>
          </div>
        </div>
      </section>

      {/* Driveway Fit Feature Showcase */}
      <section className="py-24 bg-background overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            {/* Visual: driveway fit UI mockup */}
            <div className="relative order-2 lg:order-1">
              <div className="bg-card rounded-2xl border border-border shadow-2xl overflow-hidden">
                <div className="p-5 border-b border-border">
                  <div className="flex items-center gap-2 mb-1">
                    <HomeIcon className="w-5 h-5 text-primary" />
                    <span className="font-bold">Will It Fit?</span>
                  </div>
                  <p className="text-xs text-muted-foreground">This 40′ Fifth Wheel · 8.5′ wide</p>
                </div>
                <div className="p-5 space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="bg-muted rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground mb-1">Driveway Length</div>
                      <div className="font-bold text-lg">45 ft</div>
                    </div>
                    <div className="bg-muted rounded-lg p-3 text-center">
                      <div className="text-xs text-muted-foreground mb-1">Driveway Width</div>
                      <div className="font-bold text-lg">12 ft</div>
                    </div>
                  </div>
                  <div className="rounded-xl p-4 bg-green-50 border border-green-200 flex items-start gap-3">
                    <div className="w-7 h-7 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                      <Check className="w-4 h-4 text-white" />
                    </div>
                    <div>
                      <div className="font-bold text-green-700">It fits your driveway!</div>
                      <div className="text-xs text-green-600 mt-1">
                        <div>✓ Length: 40′ RV vs 45′ driveway</div>
                        <div>✓ Width: 8.5′ RV vs 12′ driveway</div>
                      </div>
                    </div>
                  </div>
                  <div className="bg-muted rounded-xl h-28 flex items-center justify-center">
                    <svg viewBox="0 0 260 100" className="w-full max-w-xs" xmlns="http://www.w3.org/2000/svg">
                      <rect x="10" y="10" width="240" height="80" rx="4" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="1" />
                      <rect x="20" y="18" width="220" height="64" rx="3" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4,2" />
                      <rect x="70" y="28" width="120" height="44" rx="2" fill="rgba(34,197,94,0.15)" stroke="#22c55e" strokeWidth="2" />
                      <text x="130" y="53" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#22c55e">RV</text>
                    </svg>
                  </div>
                </div>
              </div>
              <div className="absolute -top-4 -left-4 w-32 h-32 bg-green-500/10 rounded-full blur-3xl" />
            </div>

            <div className="order-1 lg:order-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-semibold mb-6 border border-primary/20">
                <HomeIcon className="w-4 h-4" />
                Driveway Fit Check
              </div>
              <h2 className="text-4xl font-display font-bold mb-5 leading-tight">
                Will it fit in<br />your driveway?
              </h2>
              <p className="text-lg text-muted-foreground mb-8 leading-relaxed">
                Stop guessing with a measuring tape. Every listing page shows an instant fit check — just enter your driveway dimensions and we'll tell you exactly what works.
              </p>
              <ul className="space-y-3 mb-10">
                {[
                  "Scaled rectangle diagram shows RV vs. driveway",
                  "Separate length and width pass/fail lines",
                  "Save your driveway once — fit badges on every listing",
                  "3D isometric silhouette at real proportions",
                ].map((item) => (
                  <li key={item} className="flex items-start gap-3 text-sm text-foreground">
                    <Check className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                    {item}
                  </li>
                ))}
              </ul>
              <Link href="/browse">
                <Button size="lg" variant="outline" className="gap-2">
                  <ArrowRight className="w-5 h-5" /> Browse RVs &amp; Check Fit
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Why Choose Us */}
      <section className="py-24 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-16">The smarter way to buy an RV</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-8">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <ShieldCheck className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-2">Honest Pricing</h3>
              <p className="text-primary-foreground/70 text-sm leading-relaxed">Real market data on every listing. No guessing.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <MessageSquare className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-2">AI Outfitter</h3>
              <p className="text-primary-foreground/70 text-sm leading-relaxed">Chat to find your perfect RV type, layout, and budget.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <Compass className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-2">Tow Matching</h3>
              <p className="text-primary-foreground/70 text-sm leading-relaxed">Verify safe tow capacity with your exact vehicle.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <Route className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-2">Trip Planning</h3>
              <p className="text-primary-foreground/70 text-sm leading-relaxed">Map campgrounds and build shareable itineraries.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <HomeIcon className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-lg font-bold mb-2">Driveway Fit</h3>
              <p className="text-primary-foreground/70 text-sm leading-relaxed">Know before you visit whether the RV fits at home.</p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
