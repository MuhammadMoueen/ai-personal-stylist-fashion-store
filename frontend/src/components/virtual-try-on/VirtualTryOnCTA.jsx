import { ArrowRight, Camera } from "lucide-react";
import { virtualTryOnHeroBackground } from "../../data/virtual-try-on/virtualTryOnData.js";

function VirtualTryOnCTA({ onTryOnNow }) {
  return (
    <section className="relative isolate overflow-hidden border-y border-[#e4c6a7]">
      <img
        src={virtualTryOnHeroBackground}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#603919]/85 via-[#704a2c]/85 to-[#352317]/85"
      />
      <div className="mx-auto flex min-h-[190px] max-w-[1400px] flex-col items-center justify-center px-5 py-7 text-center text-white sm:min-h-[210px] sm:px-8">
        <h2 className="font-display text-[28px] font-bold leading-tight sm:text-[34px]">
          Ready to Try It On?
        </h2>
        <p className="mt-2 max-w-[620px] text-xs leading-relaxed text-white/90 sm:text-sm">
          Upload your photo and explore outfit previews using the supplied local
          images.
        </p>
        <button
          type="button"
          onClick={onTryOnNow}
          className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-full bg-[#fff4e5] px-5 text-sm font-bold text-[#4c2b12] shadow-sm transition-colors hover:bg-white hover:text-[#4c2b12] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <Camera size={17} aria-hidden="true" />
          Try Virtual Try-On Now
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </div>
    </section>
  );
}

export default VirtualTryOnCTA;
