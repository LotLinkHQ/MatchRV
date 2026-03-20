import { Link } from "wouter";
import { MapPin, Maximize2, BedDouble, Calendar, ArrowRight, Heart } from "lucide-react";
import type { Listing } from "@workspace/api-client-react/src/generated/api.schemas";
import { formatCurrency, getDealScoreInfo, formatRvType } from "@/lib/utils";
import { useAppAuth } from "@/contexts/auth-context";
import { DrivewayFitBadge } from "@/components/driveway-fit-badge";

export function ListingCard({ listing }: { listing: Listing }) {
  const dealInfo = getDealScoreInfo(listing.dealScore);
  const { isAuthenticated, isSaved, toggleSave, login } = useAppAuth();

  const primaryImage = listing.images?.[0] || `/rv-images/travel_trailer_1.png`;
  const saved = isSaved(listing.id);

  const handleSave = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      login();
      return;
    }
    toggleSave(listing.id);
  };

  return (
    <div className="group bg-card rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col h-full hover:-translate-y-1">
      <div className="relative aspect-[4/3] overflow-hidden bg-muted">
        <div className="absolute top-3 left-3 z-10">
          <div className={`px-3 py-1.5 rounded-lg text-xs font-bold shadow-md flex items-center gap-1.5 ${dealInfo.colorClass}`}>
            <span className="w-1.5 h-1.5 rounded-full bg-current opacity-75 animate-pulse" />
            {dealInfo.label}
          </div>
        </div>

        <button
          onClick={handleSave}
          className="absolute top-3 right-3 z-10 p-2 rounded-full bg-white/80 backdrop-blur hover:bg-white transition-all shadow-sm"
          aria-label={saved ? "Unsave listing" : "Save listing"}
        >
          <Heart
            className={`w-4 h-4 transition-colors ${saved ? "fill-red-500 text-red-500" : "text-gray-600"}`}
          />
        </button>

        {listing.dealSavings && listing.dealSavings > 0 && (
          <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur text-foreground px-2.5 py-1 rounded-lg text-xs font-bold shadow-sm">
            Save {formatCurrency(listing.dealSavings)}
          </div>
        )}

        <img
          src={primaryImage}
          alt={listing.title}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
      </div>

      <div className="p-5 flex flex-col flex-grow">
        <div className="text-xs text-muted-foreground font-medium mb-1 tracking-wide uppercase">
          {formatRvType(listing.type)}
        </div>

        <h3 className="font-display font-bold text-lg text-foreground line-clamp-2 leading-tight mb-2 group-hover:text-primary transition-colors">
          {listing.title}
        </h3>

        <div className="mt-auto pt-4 flex items-end justify-between">
          <div>
            <div className="text-2xl font-bold text-foreground">
              {formatCurrency(listing.price)}
            </div>
            {listing.marketValue && listing.marketValue > listing.price && (
              <div className="text-xs text-muted-foreground line-through decoration-muted-foreground/50">
                {formatCurrency(listing.marketValue)} Market
              </div>
            )}
          </div>
        </div>

        <div className="h-px w-full bg-border my-4" />

        <div className="grid grid-cols-3 gap-2 mb-4 text-xs text-muted-foreground">
          <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-muted/50 gap-1">
            <Maximize2 className="w-4 h-4 text-primary/70" />
            <span className="font-medium">{listing.length}'</span>
          </div>
          <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-muted/50 gap-1">
            <BedDouble className="w-4 h-4 text-primary/70" />
            <span className="font-medium">Sleeps {listing.sleeps}</span>
          </div>
          <div className="flex flex-col items-center justify-center p-2 rounded-lg bg-muted/50 gap-1">
            <Calendar className="w-4 h-4 text-primary/70" />
            <span className="font-medium">{listing.year}</span>
          </div>
        </div>

        <div className="flex items-center justify-between mt-1">
          <div className="flex items-center text-sm text-muted-foreground gap-1.5">
            <MapPin className="w-4 h-4 text-primary" />
            <span className="truncate max-w-[140px]">{listing.location}</span>
          </div>
          <Link href={`/listing/${listing.id}`}>
            <button className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary group-hover:bg-primary group-hover:text-white transition-colors">
              <ArrowRight className="w-4 h-4" />
            </button>
          </Link>
        </div>

        <DrivewayFitBadge rvLength={listing.length} rvWidth={listing.widthFt} />
      </div>
    </div>
  );
}
