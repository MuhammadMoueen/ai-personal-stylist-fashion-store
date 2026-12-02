import { useState } from "react";
import { ArrowRight, Camera, ShieldCheck, Shirt, Zap } from "lucide-react";
import {
  modelPreviews,
  virtualTryOnHeroBackground,
} from "../../data/virtual-try-on/virtualTryOnData.js";

const benefits = [
  { icon: Zap, label: "Instant", secondLine: "Preview" },
  { icon: Shirt, label: "Multiple", secondLine: "Outfits" },
  { icon: ShieldCheck, label: "Private &", secondLine: "Local Only" },
];

function VirtualTryOnHero({ onTryOnNow }) {
  const [activePreviewIndex, setActivePreviewIndex] = useState(0);
  const activePreview = modelPreviews[activePreviewIndex];

  return (
    <section className="relative isolate overflow-hidden bg-[#ead0b5]">
      <img
        src={virtualTryOnHeroBackground}
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff6ed]/95 via-[#fff6ed]/60 to-[#c79569]/20"
      />

      <div className="mx-auto grid max-w-[1440px] items-center gap-6 px-5 py-7 sm:px-7 sm:py-9 lg:grid-cols-[0.95fr_1.05fr] lg:gap-10 lg:px-12 lg:py-5">
        <div className="max-w-[530px] py-2 sm:py-4">
          <p className="inline-flex items-center gap-2 rounded-full border border-[#d7b48e] bg-[#fff4e5]/90 px-3 py-1.5 text-xs font-bold text-[#5b371a]">
            <Zap size={15} aria-hidden="true" />
            AI Feature
          </p>
          <h1 className="mt-4 font-display text-[clamp(42px,6.2vw,68px)] font-bold leading-[0.91] tracking-[-1.8px] text-[#3d2818]">
            AI Virtual
            <br />
            Try-On
          </h1>
          <p className="mt-4 max-w-[420px] text-sm leading-relaxed text-[#33251a] sm:text-base">
            Upload a photo to preview supplied outfit looks in this frontend
            demo. AI image processing is not connected yet.
          </p>

          <ul className="mt-5 grid max-w-[390px] grid-cols-3 divide-x divide-[#c6a27e]">
            {benefits.map(({ icon: Icon, label, secondLine }) => (
              <li
                key={label}
                className="flex flex-col items-center px-2 text-center text-[#573716]"
              >
                <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
                <span className="mt-1 text-[11px] font-bold leading-tight sm:text-xs">
                  {label}
                  <br />
                  {secondLine}
                </span>
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={onTryOnNow}
            className="mt-5 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-[#684016] px-6 text-sm font-bold text-white shadow-[0_6px_18px_rgba(74,42,16,0.2)] transition-colors hover:bg-[#855523] hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316]"
          >
            <Camera size={19} aria-hidden="true" />
            Try Virtual Try-On Now
            <ArrowRight size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="mx-auto grid w-full max-w-[610px] grid-cols-[minmax(0,1fr)_minmax(86px,0.38fr)] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(112px,0.38fr)] sm:gap-5 lg:gap-6">
          <img
            src={activePreview.src}
            alt={activePreview.alt}
            fetchPriority="high"
            decoding="async"
            className="aspect-[0.96] max-h-[380px] w-full rounded-[28px] object-cover object-center shadow-[0_12px_30px_rgba(73,45,24,0.15)] sm:rounded-[34px]"
          />

          <div className="relative grid gap-2.5 sm:gap-3">
            <ArrowRight
              size={39}
              strokeWidth={2.2}
              className="absolute -left-7 top-1/2 z-10 hidden -translate-y-1/2 rounded-full bg-[#a66b24] p-1.5 text-white sm:block"
              aria-hidden="true"
            />
            {modelPreviews.slice(1).map((preview, index) => {
              const previewIndex = index + 1;
              const isSelected = activePreviewIndex === previewIndex;

              return (
                <button
                  key={preview.src}
                  type="button"
                  aria-label={`Preview ${preview.label}`}
                  aria-pressed={isSelected}
                  onClick={() => setActivePreviewIndex(previewIndex)}
                  className={`overflow-hidden rounded-[17px] border-[3px] bg-[#f2dfcc] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] sm:rounded-[22px] ${
                    isSelected
                      ? "border-[#704316] shadow-md"
                      : "border-white/90 hover:border-[#c48e54]"
                  }`}
                >
                  <img
                    src={preview.src}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="aspect-[1.36] w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

export default VirtualTryOnHero;
