import { Layout } from "@/components/layout";
import { SEO } from "@/components/seo";
import { Link } from "wouter";
import { Compass, TrendingDown, Shield, Users, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui-elements";

export function About() {
  return (
    <Layout>
      <SEO
        title="About LotLink — AI-Powered RV Marketplace"
        description="LotLink is built by adventurers for adventurers. Learn how our AI-powered deal scoring, tow matching, and real inventory data help you buy and sell RVs with confidence."
        canonical="https://lotlink.com/about"
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Compass className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-4xl font-display font-bold mb-3">About RV Marketplace</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Your honest guide to finding the perfect RV. Built by adventurers, for adventurers.
          </p>
        </div>

        <div className="space-y-10">
          <section className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            <h2 className="text-2xl font-display font-bold mb-4">Our Mission</h2>
            <p className="text-muted-foreground leading-relaxed">
              RV shopping shouldn't feel like a gamble. We started RV Marketplace because we were frustrated by the lack of transparency in RV pricing. Too many buyers overpay, and too many great deals go unnoticed. Our mission is simple: give every RV buyer the data they need to make a confident decision.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-4">
              We focus on the Pacific Northwest — Washington, Oregon, and Idaho — because this is our backyard. We know these dealers, these roads, and these adventures. By staying focused, we can offer deeper insights than any national marketplace.
            </p>
          </section>

          <section className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            <h2 className="text-2xl font-display font-bold mb-6">How Deal Scoring Works</h2>
            <p className="text-muted-foreground leading-relaxed mb-6">
              Every listing on RV Marketplace gets an automated deal score comparing the asking price against our estimated market value. We analyze comparable sales, market trends, and listing specifics to generate a fair estimate.
            </p>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                  <h4 className="font-semibold text-green-900">Great Deal</h4>
                </div>
                <p className="text-sm text-green-800">10%+ below market value. These are the listings worth acting on fast.</p>
              </div>
              <div className="bg-lime-50 border border-lime-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-lime-500" />
                  <h4 className="font-semibold text-lime-900">Good Deal</h4>
                </div>
                <p className="text-sm text-lime-800">5-10% below market value. A solid price with room for further negotiation.</p>
              </div>
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <h4 className="font-semibold text-yellow-900">Fair Deal</h4>
                </div>
                <p className="text-sm text-yellow-800">Within 5% of market value. Competitively priced for the current market.</p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <h4 className="font-semibold text-red-900">High Price / Overpriced</h4>
                </div>
                <p className="text-sm text-red-800">Above market value. Room to negotiate or consider other options.</p>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            <h2 className="text-2xl font-display font-bold mb-6">Why We Built This</h2>
            <div className="grid sm:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <TrendingDown className="w-6 h-6 text-primary" />
                </div>
                <h4 className="font-semibold mb-1">Price Transparency</h4>
                <p className="text-sm text-muted-foreground">See exactly how each listing compares to market value — no hidden games.</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Shield className="w-6 h-6 text-primary" />
                </div>
                <h4 className="font-semibold mb-1">Buyer Protection</h4>
                <p className="text-sm text-muted-foreground">AI-powered insights help you avoid overpaying or buying the wrong RV.</p>
              </div>
              <div className="text-center">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto mb-3">
                  <Users className="w-6 h-6 text-primary" />
                </div>
                <h4 className="font-semibold mb-1">Community First</h4>
                <p className="text-sm text-muted-foreground">Built by PNW RV owners who know the lifestyle and the market.</p>
              </div>
            </div>
          </section>

          <section className="bg-card border border-border rounded-2xl p-6 sm:p-8">
            <h2 className="text-2xl font-display font-bold mb-6">Our Team</h2>
            <p className="text-muted-foreground mb-6">
              RV Marketplace is a small, passionate team of developers, data scientists, and RV enthusiasts based in the Pacific Northwest. We combine deep market knowledge with modern technology to create the best RV buying experience.
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { name: "Alex M.", role: "Founder & CEO" },
                { name: "Sarah K.", role: "Head of Data" },
                { name: "Mike R.", role: "Lead Engineer" },
                { name: "Jen L.", role: "UX Design" },
              ].map((person) => (
                <div key={person.name} className="text-center">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-2">
                    <Users className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <p className="font-medium text-sm">{person.name}</p>
                  <p className="text-xs text-muted-foreground">{person.role}</p>
                </div>
              ))}
            </div>
          </section>

          <div className="text-center">
            <Link href="/browse">
              <Button size="lg" className="gap-2">
                Start Shopping <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
