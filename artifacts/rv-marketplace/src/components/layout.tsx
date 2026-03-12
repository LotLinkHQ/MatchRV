import { Link, useLocation } from "wouter";
import { Compass, Menu, X, Search, Heart, User } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui-elements";
import { cn } from "@/lib/utils";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navLinks = [
    { href: "/browse", label: "Shop RVs" },
    { href: "/outfitter", label: "AI Outfitter", badge: "New" },
    { href: "/sell", label: "Sell Your RV" },
    { href: "/finance", label: "Financing" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-50 w-full border-b border-border/50 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center gap-2 group">
              <div className="bg-primary text-primary-foreground p-2 rounded-xl group-hover:scale-105 transition-transform">
                <Compass className="w-6 h-6" />
              </div>
              <span className="font-display font-bold text-2xl tracking-tight text-foreground">
                Outfitter<span className="text-primary">RV</span>
              </span>
            </Link>

            {/* Desktop Navigation */}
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

            {/* Desktop Actions */}
            <div className="hidden md:flex items-center gap-4">
              <button className="text-muted-foreground hover:text-foreground transition-colors p-2">
                <Search className="w-5 h-5" />
              </button>
              <button className="text-muted-foreground hover:text-foreground transition-colors p-2">
                <Heart className="w-5 h-5" />
              </button>
              <div className="h-6 w-px bg-border mx-2"></div>
              <Button variant="outline" size="sm" className="hidden lg:flex gap-2">
                <User className="w-4 h-4" />
                Sign In
              </Button>
            </div>

            {/* Mobile Menu Button */}
            <button 
              className="md:hidden p-2 text-foreground"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            >
              {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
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
              <div className="pt-4 mt-2 border-t border-border">
                <Button className="w-full justify-center">Sign In</Button>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 flex flex-col">
        {children}
      </main>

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
