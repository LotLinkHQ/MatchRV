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
