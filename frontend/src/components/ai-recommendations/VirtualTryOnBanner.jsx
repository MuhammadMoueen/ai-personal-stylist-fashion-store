import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import tryOnImage from "../../assets/Model/AI-Recommendations/footer/footer pic.webp";

function VirtualTryOnBanner() {
  return (
    <section
      aria-labelledby="virtual-try-on-heading"
      className="relative mx-auto mb-8 mt-8 flex max-w-[1188px] flex-col overflow-hidden rounded-[22px] border border-[#f0ddc9] bg-gradient-to-r from-[#f7e5d4] to-[#f2d4b8] shadow-[0_6px_18px_rgba(83,49,22,0.08)] sm:mb-10 sm:mt-10 sm:min-h-[142px] sm:flex-row sm:items-center"
    >
      <div className="relative h-[170px] shrink-0 sm:h-[156px] sm:w-[230px] lg:w-[280px]">
        <img
          src={tryOnImage}
          alt="Virtual try-on preview showing a model in a fashion app"
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-contain object-bottom sm:scale-[1.18] sm:origin-bottom"
        />
      </div>
      <div className="relative z-10 flex flex-1 flex-col gap-4 px-5 pb-5 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5 sm:py-5 lg:px-8">
        <div>
          <h2
            id="virtual-try-on-heading"
            className="font-display text-[25px] font-bold leading-tight text-[#362417] sm:text-[28px]"
          >
            Try It on Virtually
          </h2>
          <p className="mt-1 text-[13px] leading-relaxed text-[#302319] sm:text-sm">
            See how these outfits look on you with our AI Virtual Try-On.
          </p>
        </div>
        <Link
          to="/virtual-try-on"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#704316] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24]"
        >
          Try Virtual Try-On
          <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default VirtualTryOnBanner;
