import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/auth-context";
import { Home } from "@/pages/home";
import { Browse } from "@/pages/browse";
import { ListingDetail } from "@/pages/listing-detail";
import { Outfitter } from "@/pages/outfitter";
import { Admin } from "@/pages/admin";
import { Account } from "@/pages/account";
import { Saved } from "@/pages/saved";
import { Searches } from "@/pages/searches";
import { Alerts } from "@/pages/alerts";
import { Messages } from "@/pages/messages";
import { Finance } from "@/pages/finance";
import { Sell } from "@/pages/sell";
import { TowGuide } from "@/pages/tow-guide";
import { About } from "@/pages/about";
import { Terms } from "@/pages/terms";
import { Privacy } from "@/pages/privacy";
import { Dealers } from "@/pages/dealers";
import { Discover } from "@/pages/discover";
import { Contact } from "@/pages/contact";
import { Trips } from "@/pages/trips";
import { TripDetail } from "@/pages/trip-detail";
import { ARDriveway } from "@/pages/ar-driveway";
import { RvsForSale } from "@/pages/rvs-for-sale";
import { TravelTrailersForSale } from "@/pages/travel-trailers-for-sale";
import { FifthWheelsForSale } from "@/pages/fifth-wheels-for-sale";
import { ClassARvsForSale } from "@/pages/class-a-rvs-for-sale";
import { ClassBRvsForSale } from "@/pages/class-b-rvs-for-sale";
import { ClassCRvsForSale } from "@/pages/class-c-rvs-for-sale";
import { ToyHaulersForSale } from "@/pages/toy-haulers-for-sale";
import { RvDealers } from "@/pages/rv-dealers";
import { GuidesIndex } from "@/pages/guides/index";
import { HowToBuyAUsedRv } from "@/pages/guides/how-to-buy-a-used-rv";
import { BestRvsForFamilies } from "@/pages/guides/best-rvs-for-families";
import { BestRvsForFullTimeLiving } from "@/pages/guides/best-rvs-for-full-time-living";
import { MotorhomeVsTravelTrailer } from "@/pages/guides/motorhome-vs-travel-trailer";
import { RvFinancingGuide } from "@/pages/guides/rv-financing-guide";
import { TowingGuide } from "@/pages/guides/towing-guide";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 5 * 60 * 1000,
      retry: false,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/browse" component={Browse} />
      <Route path="/listing/:id" component={ListingDetail} />
      <Route path="/outfitter" component={Outfitter} />
      <Route path="/admin" component={Admin} />
      <Route path="/account" component={Account} />
      <Route path="/saved" component={Saved} />
      <Route path="/searches" component={Searches} />
      <Route path="/alerts" component={Alerts} />
      <Route path="/messages" component={Messages} />
      <Route path="/finance" component={Finance} />
      <Route path="/sell" component={Sell} />
      <Route path="/tow-guide" component={TowGuide} />
      <Route path="/about" component={About} />
      <Route path="/terms" component={Terms} />
      <Route path="/privacy" component={Privacy} />
      <Route path="/dealers" component={Dealers} />
      <Route path="/discover" component={Discover} />
      <Route path="/contact" component={Contact} />
      <Route path="/trips" component={Trips} />
      <Route path="/trips/:id" component={TripDetail} />
      <Route path="/ar" component={ARDriveway} />
      {/* SEO category pages */}
      <Route path="/rvs-for-sale" component={RvsForSale} />
      <Route path="/travel-trailers-for-sale" component={TravelTrailersForSale} />
      <Route path="/fifth-wheels-for-sale" component={FifthWheelsForSale} />
      <Route path="/class-a-rvs-for-sale" component={ClassARvsForSale} />
      <Route path="/class-b-rvs-for-sale" component={ClassBRvsForSale} />
      <Route path="/class-c-rvs-for-sale" component={ClassCRvsForSale} />
      <Route path="/toy-haulers-for-sale" component={ToyHaulersForSale} />
      <Route path="/rv-dealers" component={RvDealers} />
      {/* Buyer guides */}
      <Route path="/guides" component={GuidesIndex} />
      <Route path="/guides/how-to-buy-a-used-rv" component={HowToBuyAUsedRv} />
      <Route path="/guides/best-rvs-for-families" component={BestRvsForFamilies} />
      <Route path="/guides/best-rvs-for-full-time-living" component={BestRvsForFullTimeLiving} />
      <Route path="/guides/motorhome-vs-travel-trailer" component={MotorhomeVsTravelTrailer} />
      <Route path="/guides/rv-financing-guide" component={RvFinancingGuide} />
      <Route path="/guides/towing-guide" component={TowingGuide} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <AuthProvider>
          <Router />
        </AuthProvider>
      </WouterRouter>
    </QueryClientProvider>
  );
}

export default App;
