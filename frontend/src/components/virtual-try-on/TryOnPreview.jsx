import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import { modelPreviews } from "../../data/virtual-try-on/virtualTryOnData.js";

function TryOnPreview({
  selectedOutfit,
  outfits,
  photoPreviewUrl,
  resultImageUrl,
  providerConfigured,
  tryOnStatus,
  tryOnMessage,
  onPhotoPreviewError,
  onSelectOutfit,
  onPrevious,
  onNext,
  onTryOnNow,
}) {
  const selectedIndex = outfits.findIndex(
    (outfit) => outfit.id === selectedOutfit?.id,
  );
  const previewStartIndex = selectedIndex < 0 ? 0 : selectedIndex;
  const previewOutfits = Array.from(
    { length: Math.min(4, outfits.length) },
    (_, offset) => outfits[(previewStartIndex + offset) % outfits.length],
  );
  const modelPreview = modelPreviews[selectedOutfit?.previewIndex ?? 0];
  const isLoading = tryOnStatus === "loading";
  const isComplete = Boolean(resultImageUrl);

  return (
    <section
      aria-labelledby="try-on-preview-heading"
      aria-busy={isLoading}
      className="min-w-0 rounded-[22px] border border-[#ead4bd] bg-[#fffaf5] p-3.5 shadow-[0_5px_16px_rgba(83,49,22,0.06)] sm:p-4"
    >
      <div className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2
          id="try-on-preview-heading"
          className="font-display text-[17px] font-bold text-[#302116] sm:text-lg"
        >
          Virtual Try-On Preview
        </h2>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#f5e8d9] px-2.5 py-1 text-[10px] font-semibold text-[#69431f]">
          <Sparkles size={12} aria-hidden="true" />
          {providerConfigured ? "Provider connected" : "Coming Soon"}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-[18px] bg-[#eed8c2]">
        <img
          src={resultImageUrl || photoPreviewUrl || modelPreview.src}
          alt={
            isComplete
              ? "AI-generated virtual try-on result"
              : photoPreviewUrl
              ? "Your selected photo shown in the local preview"
              : selectedOutfit
                ? modelPreview.alt
                : "Sample model preview. Upload a photo and choose an outfit to continue."
          }
          className="aspect-[0.94] max-h-[510px] w-full object-cover object-center"
          decoding="async"
          onError={() => onPhotoPreviewError(photoPreviewUrl)}
        />

        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-[#fffaf5]/95 px-2.5 py-1.5 text-[10px] font-bold text-[#4c3217] shadow-sm">
          {isComplete
            ? "Generated result"
            : photoPreviewUrl
            ? "Your photo"
            : selectedOutfit
              ? "Sample model"
              : "Choose an outfit"}
        </span>

        <button
          type="button"
          aria-label="Previous outfit preview"
          onClick={onPrevious}
          className="absolute left-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[#ead9ca] bg-[#fffaf5]/95 text-[#593719] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316]"
        >
          <ChevronLeft size={21} aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label="Next outfit preview"
          onClick={onNext}
          className="absolute right-2.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full border border-[#ead9ca] bg-[#fffaf5]/95 text-[#593719] shadow-sm hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316]"
        >
          <ChevronRight size={21} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-2.5 grid grid-cols-4 gap-1.5">
        {previewOutfits.map((outfit) => {
          const isSelected = outfit.id === selectedOutfit?.id;

          return (
            <button
              key={outfit.id}
              type="button"
              aria-label={`Preview ${outfit.name}`}
              aria-pressed={Boolean(isSelected)}
              onClick={() => onSelectOutfit(outfit.id)}
              className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-[#f6e7d8] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] ${
                isSelected
                  ? "border-[#704316]"
                  : "border-[#ead9ca] hover:border-[#be8c59]"
              }`}
            >
              <img
                src={outfit.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover ${
                  outfit.hasEmbeddedSelectionMark && !isSelected
                    ? "scale-[1.55]"
                    : ""
                }`}
              />
              {isSelected && !outfit.hasEmbeddedSelectionMark && (
                <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-[#704316] text-white shadow-sm">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-2 flex items-center justify-between gap-2 px-1">
        <p className="min-w-0 truncate text-xs font-bold text-[#302319]">
          {selectedOutfit?.name ?? "No outfit selected"}
        </p>
        <p className="shrink-0 text-[10px] text-[#705a46]">
          {photoPreviewUrl
            ? "Photo preview"
            : selectedOutfit
              ? modelPreview.label
              : "Sample look"}
        </p>
      </div>
      <p className="mt-2 px-1 text-[10px] leading-relaxed text-[#705a46]">
        {isComplete
          ? "Result image returned by the configured virtual try-on provider."
          : photoPreviewUrl
            ? "Your photo is only previewed in this browser until you submit it to a configured provider."
            : "Sample model preview only. No generated image is shown until a provider returns one."}
      </p>

      {tryOnMessage && (
        <p
          role={
            tryOnStatus === "error" || tryOnStatus === "unavailable"
              ? "alert"
              : "status"
          }
          className={`mt-2 rounded-lg px-3 py-2 text-xs leading-relaxed ${
            tryOnStatus === "error" || tryOnStatus === "unavailable"
              ? "bg-[#fff0ed] text-[#8d2b24]"
              : "bg-[#edf4e9] text-[#36532a]"
          }`}
        >
          {tryOnMessage}
        </p>
      )}

      <button
        type="button"
        onClick={onTryOnNow}
        disabled={isLoading || !providerConfigured || !selectedOutfit}
        className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#704316] px-4 text-sm font-bold text-white transition-colors hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoading ? (
          <>
            <LoaderCircle size={17} className="animate-spin" aria-hidden="true" />
            Sending your photo to the provider...
          </>
        ) : (
          <>
            <Sparkles size={17} aria-hidden="true" />
            {providerConfigured
              ? selectedOutfit
                ? "Generate Try-On Image"
                : "Choose a Product"
              : "Virtual Try-On Coming Soon"}
          </>
        )}
      </button>
    </section>
  );
}

export default TryOnPreview;
