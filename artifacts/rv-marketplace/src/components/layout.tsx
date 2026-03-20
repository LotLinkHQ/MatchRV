import { Link, useLocation } from "wouter";
import { Menu, X, Search, Heart, User, LogOut, Bookmark, Bell, MessageSquare, Settings } from "lucide-react";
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
    { href: "/discover", label: "Discover" },
    { href: "/trips", label: "Trip Planner" },
    { href: "/sell", label: "Sell Your RV" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="font-display font-black text-2xl tracking-tighter text-[#004329]">
                Forest &amp; Frontier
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
              {/* Journey Progress bar — shown on Discover page */}
              {location === "/discover" && (
                <div className="flex flex-col items-end mr-2">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#004329]/60">Journey Progress</span>
                  <div className="w-28 h-1.5 bg-[#e9e8e7] rounded-full overflow-hidden mt-1">
                    <div className="w-[65%] h-full bg-[#004329] rounded-full shadow-[0_0_8px_rgba(0,67,41,0.4)]" />
                  </div>
                </div>
              )}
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
              {!isAuthenticated && (
                <Link href="/browse">
                  <button className="bg-gradient-to-br from-[#004329] to-[#1a5c3d] text-white px-6 py-2.5 rounded-full font-bold shadow-lg hover:scale-95 transition-transform active:scale-90 text-sm">
                    Book Now
                  </button>
                </Link>
              )}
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

      <footer className="bg-[#f0ede8] w-full py-16 px-4 sm:px-8 mt-auto">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 max-w-7xl mx-auto">
          <div className="space-y-5">
            <span className="text-xl font-display font-black text-[#004329]">Forest &amp; Frontier</span>
            <p className="text-zinc-600 text-sm leading-relaxed">Redefining outdoor luxury through premium peer-to-peer mobility.</p>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Company</h6>
            <ul className="space-y-3 text-sm text-zinc-600">
              <li><Link href="/about" className="hover:text-[#004329] transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-[#004329] transition">Contact</Link></li>
              <li><Link href="/dealers" className="hover:text-[#004329] transition">For Dealers</Link></li>
            </ul>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Support</h6>
            <ul className="space-y-3 text-sm text-zinc-600">
              <li><Link href="/outfitter" className="hover:text-[#004329] transition">AI Outfitter</Link></li>
              <li><Link href="/trips" className="hover:text-[#004329] transition">Trip Planner</Link></li>
              <li><Link href="/tow-guide" className="hover:text-[#004329] transition">Towing Guide</Link></li>
            </ul>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Newsletter</h6>
            <p className="text-sm text-zinc-600 mb-4">Join the expedition list for rare finds and routes.</p>
            <div className="relative">
              <input
                type="email"
                placeholder="Email"
                className="w-full bg-white border-none rounded-full px-5 py-3 focus:ring-2 focus:ring-[#004329] outline-none text-sm"
              />
              <button className="absolute right-2 top-1.5 bg-[#004329] text-white px-4 py-1.5 rounded-full text-xs font-bold">
                Join
              </button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto border-t border-[#004329]/10 mt-14 pt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-500 gap-4">
          <span>&copy; {new Date().getFullYear()} Forest &amp; Frontier Expedition Co. All rights reserved.</span>
          <div className="flex gap-6">
            <a href="#" className="hover:text-[#004329]">Terms</a>
            <a href="#" className="hover:text-[#004329]">Privacy</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
