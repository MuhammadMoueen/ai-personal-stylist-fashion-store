import { Check } from "lucide-react";

function OutfitSelector({
  activeCategory,
  categories,
  outfits,
  selectedOutfitId,
  onCategoryChange,
  onSelectOutfit,
}) {
  return (
    <section
      aria-labelledby="choose-outfit-heading"
      className="rounded-[22px] border border-[#ead4bd] bg-[#fffaf5] p-4 shadow-[0_5px_16px_rgba(83,49,22,0.06)] sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2
          id="choose-outfit-heading"
          className="font-display text-[19px] font-bold text-[#302116]"
        >
          Choose Outfit
        </h2>
        <span className="text-[10px] font-medium text-[#705a46]">
          {outfits.length} styles
        </span>
      </div>

      <div
        role="group"
        aria-label="Filter outfits by category"
        className="mt-3 flex flex-wrap gap-1.5"
      >
        {categories.map((category) => {
          const isActive = activeCategory === category;

          return (
            <button
              key={category}
              type="button"
              aria-pressed={isActive}
              onClick={() => onCategoryChange(category)}
              className={`min-h-8 rounded-full px-3 text-[10px] font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] ${
                isActive
                  ? "bg-[#704316] text-white hover:bg-[#8a5827]"
                  : "border border-[#f0dfce] bg-[#f8eadc] text-[#35271b] hover:bg-[#f1dcc7]"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {outfits.length ? (
        <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-2.5">
        {outfits.map((outfit) => {
          const isSelected = outfit.id === selectedOutfitId;

          return (
            <button
              key={outfit.id}
              type="button"
              aria-label={`Select ${outfit.name}`}
              aria-pressed={isSelected}
              onClick={() => onSelectOutfit(outfit.id)}
              className={`group relative aspect-square min-w-0 overflow-hidden rounded-xl border-2 bg-[#f5e6d7] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316] ${
                isSelected
                  ? "border-[#704316] shadow-[0_0_0_2px_rgba(112,67,22,0.12)]"
                  : "border-transparent hover:border-[#c69a6c]"
              }`}
            >
              <img
                src={outfit.image}
                alt=""
                loading="lazy"
                decoding="async"
                className={`h-full w-full object-cover transition-transform duration-300 motion-reduce:transition-none ${
                  outfit.hasEmbeddedSelectionMark && !isSelected
                    ? "scale-[1.55]"
                    : "group-hover:scale-[1.03]"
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
      ) : (
        <p className="mt-3 text-xs text-[#705a46]">
          No catalog products are available in this category.
        </p>
      )}
    </section>
  );
}

export default OutfitSelector;
