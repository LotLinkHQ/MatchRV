import { Link, useLocation } from "wouter";
import { Menu, X, Search, Heart, User, LogOut, Bookmark, Bell, MessageSquare, Settings, Map, Compass, Sparkles, Home } from "lucide-react";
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

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  const navLinks = [
    { href: "/browse", label: "Shop RVs" },
    { href: "/outfitter", label: "AI Outfitter", badge: "New" },
    { href: "/discover", label: "Discover" },
    { href: "/trips", label: "Trip Planner" },
    { href: "/sell", label: "Sell Your RV" },
  ];

  const bottomNavLinks = [
    { href: "/browse", label: "Browse", icon: Home },
    { href: "/discover", label: "Discover", icon: Compass },
    { href: "/outfitter", label: "Outfitter", icon: Sparkles },
    { href: "/trips", label: "Trips", icon: Map },
    { href: "/saved", label: "Saved", icon: Heart },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16 md:h-20">
            <Link href="/" className="flex items-center gap-2 group">
              <span className="font-display font-black text-2xl tracking-tighter text-[#004329]">
                LotLink
              </span>
              <span className="hidden sm:inline-block text-[10px] font-black uppercase tracking-widest text-[#924c00] bg-[#ffe08b]/60 px-2 py-0.5 rounded-full">
                RV
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-8">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary relative py-2",
                    location === link.href ? "text-primary font-semibold" : "text-muted-foreground"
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
              <button onClick={() => setIsSearchOpen(true)} className="text-muted-foreground hover:text-foreground transition-colors p-2" aria-label="Search">
                <Search className="w-5 h-5" />
              </button>
              <Link href="/saved">
                <button className={cn(
                  "transition-colors p-2 relative",
                  location === "/saved" ? "text-red-500" : "text-muted-foreground hover:text-foreground"
                )} aria-label="Saved listings">
                  <Heart className="w-5 h-5" />
                  {savedCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-primary text-primary-foreground text-[10px] font-bold px-1 py-0.5 rounded-full min-w-[16px] text-center leading-none">
                      {savedCount}
                    </span>
                  )}
                </button>
              </Link>
              <div className="h-6 w-px bg-border mx-1" />
              {!isAuthenticated && (
                <Link href="/browse">
                  <button className="bg-gradient-to-br from-[#004329] to-[#1a5c3d] text-white px-6 py-2.5 rounded-full font-bold shadow-lg hover:scale-95 transition-transform active:scale-90 text-sm">
                    Shop RVs
                  </button>
                </Link>
              )}
              {isAuthenticated ? (
                <div className="relative" ref={userMenuRef}>
                  <button
                    onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                    className="flex items-center gap-2 p-1.5 rounded-full hover:bg-muted transition-colors"
                    aria-label="User menu"
                  >
                    {user?.profileImageUrl ? (
                      <img src={user.profileImageUrl} alt="" className="w-8 h-8 rounded-full object-cover ring-2 ring-primary/20" />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                        <User className="w-4 h-4 text-primary" />
                      </div>
                    )}
                  </button>
                  {isUserMenuOpen && (
                    <div className="absolute right-0 top-12 w-56 bg-card border border-border rounded-xl shadow-xl py-2 z-50">
                      <div className="px-4 py-2 border-b border-border">
                        <p className="text-sm font-medium text-foreground truncate">{user?.firstName} {user?.lastName}</p>
                        <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                      </div>
                      <Link href="/account" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer font-medium">
                          <Settings className="w-4 h-4" /> My Account
                        </div>
                      </Link>
                      <div className="border-t border-border/50 mx-3 my-1" />
                      <Link href="/saved" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <Heart className="w-4 h-4" /> Saved Listings
                          {savedCount > 0 && (
                            <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{savedCount}</span>
                          )}
                        </div>
                      </Link>
                      <Link href="/searches" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <Bookmark className="w-4 h-4" /> My Searches
                        </div>
                      </Link>
                      {savedSearches.length > 0 && (
                        <div className="border-t border-border/50 mx-3 my-1">
                          {savedSearches.map((s) => {
                            const params = new URLSearchParams();
                            if (s.filters) Object.entries(s.filters).forEach(([k, v]) => { if (v != null) params.set(k, String(v)); });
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
                          <Bell className="w-4 h-4" /> Price Alerts
                        </div>
                      </Link>
                      <Link href="/messages" onClick={() => setIsUserMenuOpen(false)}>
                        <div className="flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-muted transition-colors cursor-pointer">
                          <MessageSquare className="w-4 h-4" /> Messages
                          {messageCount > 0 && (
                            <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{messageCount}</span>
                          )}
                        </div>
                      </Link>
                      <div className="border-t border-border mt-1 pt-1">
                        <button onClick={logout} className="flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-muted transition-colors w-full text-left">
                          <LogOut className="w-4 h-4" /> Sign Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <Button variant="outline" size="sm" className="hidden lg:flex gap-2" onClick={login}>
                  <User className="w-4 h-4" /> Sign In
                </Button>
              )}
            </div>

            {/* Mobile header right: search + hamburger */}
            <div className="md:hidden flex items-center gap-1">
              <button onClick={() => setIsSearchOpen(true)} className="p-2.5 text-foreground" aria-label="Search">
                <Search className="w-5 h-5" />
              </button>
              <button
                className="p-2.5 text-foreground"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Menu"
              >
                {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-card absolute w-full shadow-xl z-50">
            <div className="px-4 pt-3 pb-6 space-y-1">
              {navLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex items-center justify-between px-4 py-3.5 rounded-xl text-base font-semibold transition-colors",
                    location === link.href ? "bg-[#004329] text-white" : "text-foreground hover:bg-muted"
                  )}
                >
                  {link.label}
                  {link.badge && (
                    <span className={cn(
                      "text-xs px-2 py-0.5 rounded-full font-bold",
                      location === link.href ? "bg-white/20 text-white" : "bg-accent text-accent-foreground"
                    )}>
                      {link.badge}
                    </span>
                  )}
                </Link>
              ))}

              <div className="pt-3 mt-2 border-t border-border space-y-1">
                {isAuthenticated ? (
                  <>
                    <div className="px-4 py-2">
                      <p className="text-sm font-semibold text-foreground">{user?.firstName} {user?.lastName}</p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                    <Link href="/account" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-foreground hover:bg-muted">
                      <Settings className="w-4 h-4" /> My Account
                    </Link>
                    <Link href="/alerts" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-foreground hover:bg-muted">
                      <Bell className="w-4 h-4" /> Price Alerts
                    </Link>
                    <Link href="/messages" className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-foreground hover:bg-muted">
                      <MessageSquare className="w-4 h-4" /> Messages
                      {messageCount > 0 && (
                        <span className="ml-auto bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center">{messageCount}</span>
                      )}
                    </Link>
                    <button onClick={logout} className="flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-500 hover:bg-muted w-full text-left">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </>
                ) : (
                  <button onClick={login} className="w-full bg-[#004329] text-white py-3.5 rounded-xl font-bold text-sm">
                    Sign In to LotLink
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col pb-16 md:pb-0">
        {children}
      </main>

      <SearchOverlay isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />

      {/* Mobile bottom navigation bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-[#e3e2e2] safe-area-pb">
        <div className="flex items-stretch">
          {bottomNavLinks.map(({ href, label, icon: Icon }) => {
            const active = location === href || (href === "/browse" && location.startsWith("/listing"));
            return (
              <Link key={href} href={href} className="flex-1">
                <div className={cn(
                  "flex flex-col items-center justify-center gap-0.5 py-2.5 px-1 transition-colors",
                  active ? "text-[#004329]" : "text-[#707972]"
                )}>
                  <div className="relative">
                    <Icon className={cn("w-5 h-5", active && "stroke-[2.5]")} />
                    {href === "/saved" && savedCount > 0 && (
                      <span className="absolute -top-1 -right-1.5 bg-red-500 text-white text-[9px] font-bold px-1 rounded-full min-w-[14px] text-center leading-tight">
                        {savedCount}
                      </span>
                    )}
                  </div>
                  <span className={cn("text-[10px] font-semibold leading-none", active ? "font-black" : "")}>{label}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </nav>

      <footer className="bg-[#f0ede8] w-full py-16 px-4 sm:px-8 mt-auto hidden md:block">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-10 max-w-7xl mx-auto">
          <div className="col-span-2 space-y-5">
            <div className="flex items-center gap-2">
              <span className="text-xl font-display font-black text-[#004329]">LotLink</span>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#924c00] bg-[#ffe08b]/60 px-2 py-0.5 rounded-full">RV</span>
            </div>
            <p className="text-zinc-600 text-sm leading-relaxed">AI-powered RV marketplace. Smarter shopping, selling, matching, and dealer tools — all in one place.</p>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Browse by Type</h6>
            <ul className="space-y-3 text-sm text-zinc-600">
              <li><Link href="/rvs-for-sale" className="hover:text-[#004329] transition">All RVs for Sale</Link></li>
              <li><Link href="/travel-trailers-for-sale" className="hover:text-[#004329] transition">Travel Trailers</Link></li>
              <li><Link href="/fifth-wheels-for-sale" className="hover:text-[#004329] transition">Fifth Wheels</Link></li>
              <li><Link href="/class-a-rvs-for-sale" className="hover:text-[#004329] transition">Class A Motorhomes</Link></li>
              <li><Link href="/class-b-rvs-for-sale" className="hover:text-[#004329] transition">Class B Campervans</Link></li>
              <li><Link href="/class-c-rvs-for-sale" className="hover:text-[#004329] transition">Class C Motorhomes</Link></li>
              <li><Link href="/toy-haulers-for-sale" className="hover:text-[#004329] transition">Toy Haulers</Link></li>
            </ul>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Buyer Resources</h6>
            <ul className="space-y-3 text-sm text-zinc-600">
              <li><Link href="/guides" className="hover:text-[#004329] transition">Buyer Guides</Link></li>
              <li><Link href="/guides/how-to-buy-a-used-rv" className="hover:text-[#004329] transition">How to Buy a Used RV</Link></li>
              <li><Link href="/guides/best-rvs-for-families" className="hover:text-[#004329] transition">Best RVs for Families</Link></li>
              <li><Link href="/guides/motorhome-vs-travel-trailer" className="hover:text-[#004329] transition">Motorhome vs Trailer</Link></li>
              <li><Link href="/guides/rv-financing-guide" className="hover:text-[#004329] transition">RV Financing Guide</Link></li>
              <li><Link href="/guides/towing-guide" className="hover:text-[#004329] transition">Towing Guide</Link></li>
              <li><Link href="/rv-dealers" className="hover:text-[#004329] transition">RV Dealers</Link></li>
            </ul>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Company</h6>
            <ul className="space-y-3 text-sm text-zinc-600">
              <li><Link href="/about" className="hover:text-[#004329] transition">About Us</Link></li>
              <li><Link href="/contact" className="hover:text-[#004329] transition">Contact</Link></li>
              <li><Link href="/dealers" className="hover:text-[#004329] transition">For Dealers</Link></li>
              <li><Link href="/outfitter" className="hover:text-[#004329] transition">AI Outfitter</Link></li>
              <li><Link href="/trips" className="hover:text-[#004329] transition">Trip Planner</Link></li>
              <li><Link href="/sell" className="hover:text-[#004329] transition">Sell Your RV</Link></li>
            </ul>
          </div>
          <div>
            <h6 className="font-display font-bold text-[#004329] mb-5 text-sm uppercase tracking-widest">Newsletter</h6>
            <p className="text-sm text-zinc-600 mb-4">New listings, deal alerts, and RV tips — straight to your inbox.</p>
            <div className="relative">
              <input
                type="email"
                placeholder="Your email"
                aria-label="Newsletter email"
                className="w-full bg-white border-none rounded-full px-5 py-3 focus:ring-2 focus:ring-[#004329] outline-none text-sm"
              />
              <button className="absolute right-2 top-1.5 bg-[#004329] text-white px-4 py-1.5 rounded-full text-xs font-bold hover:bg-[#1a5c3d] transition-colors">
                Join
              </button>
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto border-t border-[#004329]/10 mt-14 pt-8 flex flex-col sm:flex-row justify-between items-center text-xs text-zinc-500 gap-4">
          <span>&copy; {new Date().getFullYear()} LotLink. All rights reserved.</span>
          <div className="flex gap-6">
            <Link href="/terms" className="hover:text-[#004329]">Terms</Link>
            <Link href="/privacy" className="hover:text-[#004329]">Privacy</Link>
          </div>
        </div>
      </footer>

      {/* Mobile footer (compact) */}
      <footer className="md:hidden bg-[#f0ede8] w-full py-8 px-4 mb-16">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg font-display font-black text-[#004329]">LotLink</span>
          <span className="text-[10px] font-black uppercase tracking-widest text-[#924c00] bg-[#ffe08b]/60 px-2 py-0.5 rounded-full">RV</span>
        </div>
        <p className="text-zinc-600 text-xs mb-4">AI-powered RV marketplace. Smarter shopping and selling.</p>
        <div className="flex gap-4 text-xs text-zinc-500">
          <Link href="/terms" className="hover:text-[#004329]">Terms</Link>
          <Link href="/privacy" className="hover:text-[#004329]">Privacy</Link>
          <Link href="/about" className="hover:text-[#004329]">About</Link>
          <Link href="/contact" className="hover:text-[#004329]">Contact</Link>
        </div>
        <p className="text-[10px] text-zinc-400 mt-3">&copy; {new Date().getFullYear()} LotLink</p>
      </footer>
    </div>
  );
}
