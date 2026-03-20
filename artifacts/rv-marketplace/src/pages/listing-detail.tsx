import { useRoute } from "wouter";
import { Layout } from "@/components/layout";
import { useGetListing, useTowMatch } from "@workspace/api-client-react";
import type { TowMatchResponse } from "@workspace/api-client-react";
import { Button, Input } from "@/components/ui-elements";
import { formatCurrency, formatNumber, getDealScoreInfo, formatRvType } from "@/lib/utils";
import { MapPin, Info, Check, AlertTriangle, ShieldCheck, Truck, ArrowLeft, Image as ImageIcon, Car, Heart, Bell, MessageSquare, Send } from "lucide-react";
import { DrivewayFitChecker } from "@/components/driveway-fit-checker";
import { RvDimensionViewer } from "@/components/rv-dimension-viewer";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from "recharts";
import { useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { trackEvent } from "@/lib/analytics";
import { useAppAuth } from "@/contexts/auth-context";

export function ListingDetail() {
  const [, params] = useRoute("/listing/:id");
  const listingId = parseInt(params?.id || "0");
  
  const { data: listing, isLoading } = useGetListing(listingId, {
    query: { enabled: !!listingId }
  });

  const towMutation = useTowMatch();
  const [towForm, setTowForm] = useState({ make: "", model: "", year: "" });
  const [towResult, setTowResult] = useState<TowMatchResponse | null>(null);
  const trackedView = useRef(false);
  const { isAuthenticated, isSaved, toggleSave, login } = useAppAuth();
  const [contactMsg, setContactMsg] = useState("");
  const [contactSent, setContactSent] = useState(false);
  const [alertPrice, setAlertPrice] = useState("");
  const [alertSet, setAlertSet] = useState(false);

  useEffect(() => {
    if (listing && !trackedView.current) {
      trackedView.current = true;
      trackEvent("listing_view", {
        listingId: listing.id,
        dealerId: listing.dealerId as number,
        metadata: {
          title: listing.title,
          dealerName: listing.dealerName,
          type: listing.type,
          price: listing.price,
          state: listing.state,
        },
      });
    }
  }, [listing]);

  if (isLoading) {
    return <Layout><div className="flex-1 flex items-center justify-center min-h-[50vh]"><div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div></Layout>;
  }

  if (!listing) {
    return <Layout><div className="text-center py-20">Listing not found</div></Layout>;
  }

  const dealInfo = getDealScoreInfo(listing.dealScore);
  const chartData = listing.priceHistory?.map(p => ({
    date: format(new Date(p.date), 'MMM d'),
    price: p.price
  })) || [];

  const handleTowCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!towForm.make || !towForm.model || !towForm.year) return;
    try {
      const res = await towMutation.mutateAsync({
        data: {
          vehicleMake: towForm.make,
          vehicleModel: towForm.model,
          vehicleYear: parseInt(towForm.year),
          listingId: listing.id
        }
      });
      setTowResult(res);
      trackEvent("tow_check", {
        listingId: listing.id,
        dealerId: listing.dealerId as number,
        metadata: {
          vehicleMake: towForm.make,
          vehicleModel: towForm.model,
          vehicleYear: towForm.year,
          canTow: res.canTow,
        },
      });
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <Layout>
      <div className="bg-muted border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Button variant="ghost" size="sm" className="pl-0 gap-2 text-muted-foreground hover:text-foreground mb-4" onClick={() => window.history.back()}>
            <ArrowLeft className="w-4 h-4" /> Back to Search
          </Button>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
                  {listing.year} • {formatRvType(listing.type)}
                </span>
                <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded font-semibold border border-primary/20">
                  {listing.condition === 'new' ? 'New' : 'Used'}
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-display font-bold text-foreground">
                {listing.title}
              </h1>
              <div className="flex items-center gap-2 text-muted-foreground mt-2 font-medium">
                <MapPin className="w-4 h-4 text-primary" /> {listing.location} • {listing.daysOnMarket} days on market
              </div>
            </div>
            <div className="text-left md:text-right">
              <div className="text-4xl font-display font-bold text-foreground mb-1">
                {formatCurrency(listing.price)}
              </div>
              <div className="flex items-center justify-end gap-2 text-sm">
                <span className="text-muted-foreground line-through">{formatCurrency(listing.marketValue)} Est. Value</span>
                <span className={`font-bold px-2 py-0.5 rounded text-xs ${dealInfo.colorClass}`}>
                  {dealInfo.label}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Media & Details */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Gallery placeholder */}
            <div className="bg-card rounded-2xl border border-border overflow-hidden aspect-video relative group">
              <img 
                src={listing.images?.[0] || '/rv-images/travel_trailer_1.png'} 
                className="w-full h-full object-cover"
                alt={listing.title}
              />
              <div className="absolute bottom-4 right-4 bg-background/90 backdrop-blur text-foreground px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 shadow-lg cursor-pointer hover:bg-background transition">
                <ImageIcon className="w-4 h-4" /> View All Photos (24)
              </div>
            </div>

            {/* Deal Analysis Card */}
            <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h3 className="font-display font-bold text-xl mb-1">Price Analysis</h3>
                  <p className="text-sm text-muted-foreground">Powered by real-time market data</p>
                </div>
                <div className={`px-4 py-2 rounded-xl text-center ${dealInfo.colorClass}`}>
                  <div className="text-xs uppercase tracking-wider font-bold opacity-80 mb-0.5">Rating</div>
                  <div className="font-bold text-lg leading-none">{dealInfo.label}</div>
                </div>
              </div>

              {listing.dealSavings && listing.dealSavings > 0 && (
                <div className="bg-green-50 border border-green-200 text-green-800 rounded-xl p-4 mb-6 flex items-start gap-3">
                  <ShieldCheck className="w-6 h-6 flex-shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-bold">You're saving {formatCurrency(listing.dealSavings)}</h4>
                    <p className="text-sm mt-1 opacity-90">This RV is priced {formatCurrency(listing.dealSavings)} below the average market price for a {listing.year} {listing.make} {listing.model} in similar condition.</p>
                  </div>
                </div>
              )}

              {/* Price History Chart */}
              {chartData.length > 0 && (
                <div className="mt-8">
                  <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-4">Price History</h4>
                  <div className="h-[200px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                        <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6b7280' }} dy={10} />
                        <YAxis 
                          domain={['dataMin - 1000', 'dataMax + 1000']} 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 12, fill: '#6b7280' }}
                          tickFormatter={(val) => `$${val/1000}k`}
                        />
                        <RechartsTooltip 
                          formatter={(value: number) => [formatCurrency(value), 'Price']}
                          contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                        />
                        <Line type="monotone" dataKey="price" stroke="hsl(var(--primary))" strokeWidth={3} dot={{ r: 4, strokeWidth: 2 }} activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
              <h3 className="font-display font-bold text-xl mb-4">About this RV</h3>
              <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                {listing.description || "A beautiful, well-maintained RV ready for your next adventure. Contact the dealer for full details and history."}
              </p>
            </div>

            {/* Features */}
            <div className="bg-white rounded-2xl border border-border p-6 shadow-sm">
              <h3 className="font-display font-bold text-xl mb-6">Key Features</h3>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-y-4 gap-x-6">
                <FeatureItem label="Length" value={`${listing.length}'`} />
                <FeatureItem label="Sleeps" value={listing.sleeps} />
                <FeatureItem label="Slides" value={listing.slides || 0} />
                <FeatureItem label="Dry Weight" value={listing.dryWeight ? `${formatNumber(listing.dryWeight)} lbs` : 'N/A'} />
                <FeatureItem label="Hitch Weight" value={listing.hitchWeight ? `${formatNumber(listing.hitchWeight)} lbs` : 'N/A'} />
                <FeatureItem label="Fresh Water" value={listing.freshWater ? `${listing.freshWater} gal` : 'N/A'} />
              </div>
              
              {listing.features && listing.features.length > 0 && (
                <div className="mt-8 pt-8 border-t border-border">
                  <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-4">Included Amenities</h4>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {listing.features.map(f => (
                      <li key={f} className="flex items-center gap-2 text-foreground">
                        <Check className="w-4 h-4 text-primary" /> {f}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* 3D Dimension Viewer */}
            {listing.length && listing.widthFt && listing.heightFt && (
              <RvDimensionViewer
                lengthFt={listing.length}
                widthFt={listing.widthFt}
                heightFt={listing.heightFt}
                rvType={listing.type}
              />
            )}

          </div>

          {/* Right Column: Sticky Action & Dealer Info */}
          <div className="space-y-6">
            
            {/* Sticky Actions */}
            <div className="bg-white rounded-2xl border border-border p-6 shadow-xl sticky top-24">
              <div className="text-3xl font-display font-bold mb-2 text-center">{formatCurrency(listing.price)}</div>
              <p className="text-center text-sm text-muted-foreground mb-6">Excludes tax, title, and license</p>
              
              <div className="space-y-3">
                <Button
                  className="w-full text-lg h-14 bg-accent text-accent-foreground hover:bg-accent/90"
                  onClick={() => {
                    const el = document.getElementById("contact-dealer-form");
                    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                >
                  Contact Dealer
                </Button>
                <Button variant="outline" className="w-full h-12">Calculate Payments</Button>
              </div>

              <div className="flex gap-2 mt-6">
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => {
                    if (!isAuthenticated) { login(); return; }
                    toggleSave(listing.id);
                  }}
                >
                  <Heart className={`w-4 h-4 ${isSaved(listing.id) ? "fill-red-500 text-red-500" : ""}`} />
                  {isSaved(listing.id) ? "Saved" : "Save"}
                </Button>
                <Button
                  variant="outline"
                  className="flex-1 gap-2"
                  onClick={() => {
                    if (!isAuthenticated) { login(); return; }
                    if (alertSet) return;
                    const target = Math.round(listing.price * 0.9);
                    setAlertPrice(String(target));
                  }}
                >
                  <Bell className={`w-4 h-4 ${alertSet ? "text-primary" : ""}`} />
                  {alertSet ? "Alert Set" : "Price Alert"}
                </Button>
              </div>

              {alertPrice && !alertSet && (
                <div className="mt-4 p-4 bg-muted/50 rounded-xl border border-border">
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Alert me when price drops to:
                  </label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={alertPrice}
                      onChange={(e) => setAlertPrice(e.target.value)}
                      className="flex-1"
                    />
                    <Button
                      size="sm"
                      onClick={async () => {
                        try {
                          const r = await fetch("/api/user/alerts", {
                            method: "POST",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ listingId: listing.id, targetPrice: parseFloat(alertPrice) }),
                          });
                          if (!r.ok) throw new Error("Failed");
                          setAlertSet(true);
                          setAlertPrice("");
                        } catch {
                          setAlertPrice("");
                        }
                      }}
                    >
                      Set Alert
                    </Button>
                  </div>
                </div>
              )}

              {/* Dealer Info */}
              {listing.dealer && (
                <div className="mt-8 pt-6 border-t border-border">
                  <h4 className="font-bold text-sm uppercase tracking-wider text-muted-foreground mb-4">Offered By</h4>
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center font-bold text-xl text-primary border border-border">
                      {listing.dealer.name.charAt(0)}
                    </div>
                    <div>
                      <div className="font-bold text-foreground">{listing.dealer.name}</div>
                      <div className="text-sm text-muted-foreground">{listing.dealer.city}, {listing.dealer.state}</div>
                      <div className="flex items-center gap-1 mt-1 text-xs font-medium">
                        <span className="text-yellow-500">★ {listing.dealer.rating}</span>
                        <span className="text-muted-foreground">({listing.dealer.reviewCount} reviews)</span>
                      </div>
                    </div>
                  </div>

                  {contactSent ? (
                    <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800 text-sm flex items-center gap-2">
                      <Check className="w-4 h-4" /> Message sent to {listing.dealer.name}
                    </div>
                  ) : (
                    <div className="mt-4" id="contact-dealer-form">
                      <textarea
                        placeholder={`Ask ${listing.dealer.name} about this ${listing.year} ${listing.make}...`}
                        value={contactMsg}
                        onChange={(e) => setContactMsg(e.target.value)}
                        className="w-full min-h-[80px] p-3 rounded-xl border border-border bg-background text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                      <Button
                        className="w-full mt-2 gap-2"
                        disabled={!contactMsg.trim()}
                        onClick={async () => {
                          if (!isAuthenticated) { login(); return; }
                          const r = await fetch("/api/user/messages", {
                            method: "POST",
                            credentials: "include",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({
                              dealerId: listing.dealerId,
                              listingId: listing.id,
                              body: contactMsg,
                            }),
                          });
                          if (!r.ok) return;
                          setContactSent(true);
                          setContactMsg("");
                          trackEvent("dealer_contact", {
                            listingId: listing.id,
                            dealerId: listing.dealerId as number,
                          });
                        }}
                      >
                        <Send className="w-4 h-4" /> Contact Dealer
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Tow Box — Tow Match for towables, Dinghy Capacity for motorhomes */}
            {['class_a', 'class_b', 'class_c'].includes(listing.type) ? (
              <div className="bg-[#173523] text-white rounded-2xl border border-[#216E39] p-6 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Car className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="w-5 h-5 text-[#86efac]" />
                    <h3 className="font-display font-bold text-lg">Dinghy Tow Capacity</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-5 leading-relaxed">
                    This motorhome has its own hitch — bring a car along for errands, day trips, and squeezing into spots your rig can't reach.
                  </p>
                  <div className="bg-black/20 rounded-xl p-4 flex items-center gap-4">
                    <div className="bg-[#86efac]/10 rounded-lg p-3">
                      <Truck className="w-6 h-6 text-[#86efac]" />
                    </div>
                    <div>
                      <div className="text-xs text-white/50 uppercase tracking-wider mb-0.5">Typical Tow Rating</div>
                      <div className="font-bold text-xl text-white">
                        {listing.hitchWeight
                          ? `${formatNumber(listing.hitchWeight)} lbs`
                          : listing.type === 'class_a' ? 'Up to 10,000 lbs'
                          : listing.type === 'class_b' ? 'Up to 5,000 lbs'
                          : 'Up to 8,000 lbs'}
                      </div>
                      <div className="text-xs text-white/50 mt-0.5">Verify with dealer for exact rating</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#173523] text-white rounded-2xl border border-[#216E39] p-6 shadow-lg relative overflow-hidden">
                <div className="absolute top-0 right-0 p-4 opacity-10">
                  <Truck className="w-24 h-24" />
                </div>
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-2">
                    <ShieldCheck className="w-5 h-5 text-[#86efac]" />
                    <h3 className="font-display font-bold text-lg">Safe Tow Match</h3>
                  </div>
                  <p className="text-sm text-white/70 mb-6 leading-relaxed">
                    Verify your vehicle can safely tow this {listing.length ? `${listing.length}' ` : ''}{listing.make}.
                  </p>

                  {towResult ? (
                    <div className={`p-4 rounded-xl ${towResult.canTow ? 'bg-green-500/20 border border-green-500/30' : 'bg-red-500/20 border border-red-500/30'}`}>
                      <div className="flex items-start gap-3">
                        {towResult.canTow ? <Check className="w-6 h-6 text-green-400 mt-0.5" /> : <AlertTriangle className="w-6 h-6 text-red-400 mt-0.5" />}
                        <div>
                          <h4 className={`font-bold text-lg ${towResult.canTow ? 'text-green-300' : 'text-red-300'}`}>
                            {towResult.canTow ? 'Safe to Tow!' : 'Not Recommended'}
                          </h4>
                          <p className="text-sm text-white/90 mt-1">{towResult.notes}</p>
                          <Button variant="outline" size="sm" className="mt-4 bg-transparent border-white/20 hover:bg-white/10 text-white" onClick={() => setTowResult(null)}>
                            Check Another Vehicle
                          </Button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleTowCheck} className="space-y-3">
                      <Input
                        placeholder="Vehicle Year (e.g. 2022)"
                        className="bg-black/20 border-white/10 text-white placeholder:text-white/40 focus-visible:ring-white/20"
                        value={towForm.year} onChange={e => setTowForm({...towForm, year: e.target.value})}
                      />
                      <Input
                        placeholder="Make (e.g. Ford)"
                        className="bg-black/20 border-white/10 text-white placeholder:text-white/40 focus-visible:ring-white/20"
                        value={towForm.make} onChange={e => setTowForm({...towForm, make: e.target.value})}
                      />
                      <Input
                        placeholder="Model (e.g. F-150)"
                        className="bg-black/20 border-white/10 text-white placeholder:text-white/40 focus-visible:ring-white/20"
                        value={towForm.model} onChange={e => setTowForm({...towForm, model: e.target.value})}
                      />
                      <Button
                        type="submit"
                        className="w-full bg-[#86efac] text-[#064e3b] hover:bg-[#86efac]/90 font-bold"
                        disabled={towMutation.isPending}
                      >
                        {towMutation.isPending ? 'Verifying...' : 'Verify Tow Capacity'}
                      </Button>
                    </form>
                  )}
                </div>
              </div>
            )}

            {/* Driveway Fit Checker */}
            <DrivewayFitChecker listing={listing} />

          </div>
        </div>
      </div>
    </Layout>
  );
}

function FeatureItem({ label, value }: { label: string, value: string | number }) {
  return (
    <div>
      <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      <div className="font-bold text-foreground text-lg">{value}</div>
    </div>
  );
}
