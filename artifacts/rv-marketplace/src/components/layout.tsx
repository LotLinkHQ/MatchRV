import { Link, useLocation } from "wouter";
import { Compass, Menu, X, Search, Heart, User, LogOut, Bookmark, Bell, MessageSquare, Map, Settings } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Button } from "./ui-elements";
import { cn } from "@/lib/utils";
import { useAppAuth } from "@/contexts/auth-context";
import { SearchOverlay } from "./search-overlay";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { user, isAuthenticated, login, logout, messageCount, savedCount, savedSearches } = useAppAuth();
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setIsUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const navLinks = [
    { href: "/browse", label: "Shop RVs" },
    { href: "/outfitter", label: "AI Outfitter", badge: "New" },
    { href: "/trips", label: "Trip Planner" },
    { href: "/sell", label: "Sell Your RV" },
    { href: "/finance", label: "Financing" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary text-primary-foreground p-2 rounded-xl group-hover:scale-105 transition-transform">
                <Compass className="w-6 h-6" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-foreground">
                Outfitter<span className="text-primary">RV</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary relative py-2",
                    location === link.href ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {link.label}
                  {link.badge && (
                    <span className="absolute -top-1 -right-6 bg-accent text-accent-foreground text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                      {link.badge}
                    </span>
                  )}
                </Link>
              ))}
            </nav>

            <div className="hidden md:flex items-center gap-3">
              <button onClick={() => setIsSearchOpen(true)} className="text-muted-foreground hover:text-foreground transition-colors p-2">
                <Search className="w-5 h-5" />
              </button>
              <Link href="/saved">
                <button className={cn(
                  "transition-colors p-2 relative",
                  location === "/saved" ? "text-red-500" : "text-muted-foreground hover:text-foreground"
                )}>
                  <Heart className="w-5 h-5" />
                  {savedCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[10px] font-bold px-1 py-0.5 rounded-full min-w-[16px] text-center leading-none">
                      {savedCount}
                    </span>
                  )}
                </button>
              </Link>
              <div className="h-6 w-px bg-border mx-1"></div>
              {isAuthenticated ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-muted transition-colors"
                  >
                    {user?.profileImageUrl ? (
                      <img
                        src={user.profileImageUrl}
                        alt=""
                        className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/20"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-12 w-56 bg-card border border-border rounded-xl shadow-xl py-2 z-50">
                      <div className="px-4 py-2 border-b border-border">
                        <p className="text-sm font-medium text-foreground truncate">
                          {user?.firstName} {user?.lastName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                      </div>
                      <Link href="/account" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer font-medium">
                          <Settings className="w-4 h-4" />
                          My Account
                        </div>
                      </Link>
                      <div className="border-t border-border/50 mx-3 my-1" />
                      <Link href="/saved" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <Heart className="w-4 h-4" />
                          Saved Listings
                          {savedCount > 0 && (
                            <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                              {savedCount}
                            </span>
                          )}
                        </div>
                      </Link>
                      <Link href="/searches" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <Bookmark className="w-4 h-4" />
                          My Searches
                        </div>
                      </Link>
                      {savedSearches.length > 0 && (
                        <div className="border-t border-border/50 mx-3 my-1">
                          {savedSearches.map((s) => {
                            const params = new URLSearchParams();
                            if (s.filters) {
                              Object.entries(s.filters).forEach(([k, v]) => {
                                if (v != null) params.set(k, String(v));
                              });
                            }
                            const href = `/browse${params.toString() ? `?${params.toString()}` : ""}`;
                            return (
                              <Link key={s.id} href={href} onClick={() => setIsUserMenuOpen(false)}>
                                <div className="flex items-center gap-2 px-4 py-1.5 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer">
                                  <Search className="w-3 h-3 shrink-0" />
                                  <span className="truncate">{s.name}</span>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                      <Link href="/alerts" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <Bell className="w-4 h-4" />
                          Price Alerts
                        </div>
                      </Link>
                      <Link href="/messages" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <MessageSquare className="w-4 h-4" />
                          Messages
                          {messageCount > 0 && (
                            <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                              {messageCount}
                            </span>
                          )}
                        </div>
                      </Link>
                      <div className="border-t border-border mt-1 pt-1">
                        <button
                          onClick={logout}
                          className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-muted transition-colors w-full text-left"
                        >
                          <LogOut className="w-4 h-4" />
                          Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Button variant="outline" size="sm" className="hidden lg:flex gap-2" onClick={login}>
                  <User className="w-4 h-4" />
                  Sign In
                </Button>
              )}
            </div>

            <button
              className="md:hidden p-2 text-foreground"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card absolute w-full shadow-xl">
            <div className="px-4 pt-2 pb-6 space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="block px-3 py-4 text-base font-medium text-foreground hover:bg-muted rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    {link.label}
                    {link.badge && (
                      <span className="bg-accent text-accent-foreground text-xs px-2 py-0.5 rounded-full">
                        {link.badge}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
              <Link href="/saved" onClick={() => setIsMobileMenuOpen(false)}
                className="block px-3 py-4 text-base font-medium text-foreground hover:bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <Heart className="w-5 h-5" /> Saved Listings
                  {savedCount > 0 && (
                    <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                      {savedCount}
                    </span>
                  )}
                </div>
              </Link>
              {isAuthenticated && (
                <>
                  <Link href="/searches" onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-3 py-4 text-base font-medium text-foreground hover:bg-muted rounded-lg">
                    <div className="flex items-center gap-3"><Bookmark className="w-5 h-5" /> Saved Searches</div>
                  </Link>
                  <Link href="/alerts" onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-3 py-4 text-base font-medium text-foreground hover:bg-muted rounded-lg">
                    <div className="flex items-center gap-3"><Bell className="w-5 h-5" /> Price Alerts</div>
                  </Link>
                  <Link href="/messages" onClick={() => setIsMobileMenuOpen(false)}
                    className="block px-3 py-4 text-base font-medium text-foreground hover:bg-muted rounded-lg">
                    <div className="flex items-center gap-3">
                      <MessageSquare className="w-5 h-5" /> Messages
                      {messageCount > 0 && (
                        <span className="bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">
                          {messageCount}
                        </span>
                      )}
                    </div>
                  </Link>
                </>
              )}
              <div className="pt-4 mt-2 border-t border-border">
                {isAuthenticated ? (
                  <Button variant="outline" className="w-full justify-center" onClick={logout}>
                    Sign Out
                  </Button>
                ) : (
                  <Button className="w-full justify-center" onClick={login}>
                    Sign In
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      <footer className="bg-foreground text-muted border-t border-border/10 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <Link href="/" className="flex items-center gap-2">
              <Compass className="w-6 h-6 text-primary-foreground" />
              <span className="font-display font-bold text-2xl text-white">OutfitterRV</span>
            </Link>
            <p className="text-sm text-muted/70 max-w-xs">
              Your honest guide to finding the perfect RV. Powered by AI, backed by expertise.
            </p>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Shop</h4>
            <ul className="space-y-2 text-sm text-muted/70">
              <li><Link href="/browse?type=motorhome" className="hover:text-white transition">Motorhomes</Link></li>
              <li><Link href="/browse?type=travel_trailer" className="hover:text-white transition">Travel Trailers</Link></li>
              <li><Link href="/browse?type=fifth_wheel" className="hover:text-white transition">Fifth Wheels</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Tools</h4>
            <ul className="space-y-2 text-sm text-muted/70">
              <li><Link href="/outfitter" className="hover:text-white transition">AI Outfitter</Link></li>
              <li><Link href="/trips" className="hover:text-white transition">Trip Planner</Link></li>
              <li><Link href="/finance" className="hover:text-white transition">Payment Calculator</Link></li>
              <li><Link href="/tow-guide" className="hover:text-white transition">Towing Guide</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-white mb-4">Company</h4>
            <ul className="space-y-2 text-sm text-muted/70">
              <li><Link href="/about" className="hover:text-white transition">About Us</Link></li>
              <li><Link href="/dealers" className="hover:text-white transition">For Dealers</Link></li>
              <li><Link href="/contact" className="hover:text-white transition">Contact</Link></li>
            </ul>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-8 border-t border-white/10 text-xs text-muted/50 text-center">
          &copy; {new Date().getFullYear()} OutfitterRV Marketplace. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
