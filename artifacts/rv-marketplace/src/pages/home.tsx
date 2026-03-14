import { useEffect } from "react";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui-elements";
import { ListingCard } from "@/components/listing-card";
import { Compass, MessageSquare, ShieldCheck, TrendingDown, ArrowRight } from "lucide-react";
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

      {/* Why Choose Us */}
      <section className="py-24 bg-primary text-primary-foreground">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-display font-bold mb-16">The smarter way to buy an RV</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <ShieldCheck className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Honest Pricing</h3>
              <p className="text-primary-foreground/80 leading-relaxed">No more guessing games. Our algorithm compares identical units nationwide to tell you exactly where a price stands.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <MessageSquare className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-xl font-bold mb-3">AI Outfitter</h3>
              <p className="text-primary-foreground/80 leading-relaxed">Chat with our intelligent guide who asks the right questions to match you with the perfect RV type, layout, and weight.</p>
            </div>
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center mb-6">
                <Compass className="w-8 h-8 text-secondary" />
              </div>
              <h3 className="text-xl font-bold mb-3">Tow Matching</h3>
              <p className="text-primary-foreground/80 leading-relaxed">Don't buy a trailer your truck can't pull. Enter your vehicle details and we instantly verify safe towing capacity.</p>
            </div>
          </div>
        </div>
      </section>
    </Layout>
  );
}
