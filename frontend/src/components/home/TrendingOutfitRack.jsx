import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { TRENDING_OUTFIT_REFERENCE } from "../../data/trendingOutfitAssets.js";

function TrendingOutfitRack() {
  return (
    <section
      aria-labelledby="trending-outfits-heading"
      className="w-full bg-[#fff9f2] px-5 py-10 sm:px-8 sm:py-14 lg:px-14 lg:py-16"
    >
      <div className="mx-auto w-full max-w-[1364px]">
        <div className="mx-auto mb-6 max-w-2xl text-center sm:mb-8">
          <p className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-[#9a6b2e]">
            <Sparkles size={14} aria-hidden="true" />
            Curated for you
          </p>
          <h2
            id="trending-outfits-heading"
            className="mt-2 font-display text-[28px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[36px] lg:text-[42px]"
          >
            Trending Outfits
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[#694e35] sm:text-base">
            A fresh edit of statement shirts, ready for your next look.
          </p>
        </div>

        <div className="overflow-hidden rounded-[20px] border border-[#e6cda8] bg-[#f3e1c7] shadow-[0_16px_44px_rgba(83,48,16,0.12)] sm:rounded-[28px]">
          <img
            src={TRENDING_OUTFIT_REFERENCE}
            alt="Eight colorful shirts hanging on wooden hangers from a golden wardrobe rod"
            width="1364"
            height="768"
            fetchPriority="high"
            decoding="async"
            className="block h-auto w-full object-contain"
          />
        </div>

        <div className="mt-7 flex justify-center sm:mt-9">
          <Link
            to="/trending-products"
            className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#704316] px-6 text-sm font-bold text-white shadow-[0_8px_18px_rgba(87,54,23,0.18)] transition hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] sm:px-8"
          >
            View All Trending Products
            <ArrowRight
              size={17}
              aria-hidden="true"
              className="transition-transform group-hover:translate-x-1"
            />
          </Link>
        </div>
      </div>
    </section>
  );
}

export default TrendingOutfitRack;
