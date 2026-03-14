import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/contexts/auth-context";
import { Home } from "@/pages/home";
import { Browse } from "@/pages/browse";
import { ListingDetail } from "@/pages/listing-detail";
import { Outfitter } from "@/pages/outfitter";
import { Admin } from "@/pages/admin";
import { Saved } from "@/pages/saved";
import { Searches } from "@/pages/searches";
import { Alerts } from "@/pages/alerts";
import { Messages } from "@/pages/messages";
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
      <Route path="/saved" component={Saved} />
      <Route path="/searches" component={Searches} />
      <Route path="/alerts" component={Alerts} />
      <Route path="/messages" component={Messages} />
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
