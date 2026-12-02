import { Heart, ShoppingCart, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

function OutfitCard({
  outfit,
  isFavorite,
  isAiPick,
  onToggleFavorite,
  onAddToCart,
  requiresOptions,
}) {
  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[19px] border border-[#efdfcf] bg-[#fffaf5] p-2 shadow-[0_4px_14px_rgba(83,49,22,0.07)] transition duration-200 hover:-translate-y-1 hover:shadow-[0_12px_25px_rgba(83,49,22,0.12)] motion-reduce:transition-none">
      <div className="relative aspect-[1.16] overflow-hidden rounded-[14px] bg-[#f2deca]">
        <Link
          to={`/product/${outfit.slug}`}
          aria-label={`View ${outfit.name}`}
          className="block h-full w-full"
        >
          {outfit.mainImage ? (
            <img
              src={outfit.mainImage}
              alt={outfit.name}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.025] motion-reduce:transition-none"
            />
          ) : (
            <span className="grid h-full place-items-center px-4 text-center text-xs text-[#604a36]">
              Product image unavailable
            </span>
          )}
        </Link>
        {isAiPick && (
          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[#ffedc9] px-2.5 py-1.5 text-[11px] font-bold text-[#4c3217] shadow-sm">
            <Sparkles size={13} aria-hidden="true" />
            Top Match
          </span>
        )}
        <button
          type="button"
          aria-label={`${isFavorite ? "Remove" : "Add"} ${outfit.name} ${
            isFavorite ? "from" : "to"
          } wishlist`}
          aria-pressed={isFavorite}
          onClick={onToggleFavorite}
          className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full border border-[#ead9ca] bg-[#fffaf5]/95 shadow-sm transition hover:bg-[#fff1dc] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] ${
            isFavorite ? "text-[#a33c36]" : "text-[#21170f]"
          }`}
        >
          <Heart
            size={19}
            fill={isFavorite ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col px-2 pb-1 pt-2.5">
        <h3 className="font-display text-[16px] font-bold leading-tight text-[#2f2117] sm:text-[17px]">
          {outfit.name}
        </h3>
        <p className="mt-1 min-h-[34px] text-[11px] leading-[1.45] text-[#413328] sm:text-xs">
          {outfit.description}
        </p>

        <div className="mt-2.5 grid grid-cols-4 gap-1.5" aria-label="Outfit items">
          {outfit.items.map(({ src, alt }) => (
            <div
              key={src}
              className="aspect-square overflow-hidden rounded-lg border border-[#f0e2d5] bg-[#f8ede2]"
            >
              <img
                src={src}
                alt={alt}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          ))}
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
          <p className="text-sm font-extrabold text-[#21170f] sm:text-[15px]">
            PKR {outfit.price.toLocaleString("en-PK")}
          </p>
          <button
            type="button"
            onClick={onAddToCart}
            className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg bg-[#704316] px-3 text-[11px] font-bold text-white transition hover:bg-[#8a5827] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] active:translate-y-px sm:text-xs"
          >
            <ShoppingCart size={14} aria-hidden="true" />
            {requiresOptions ? "Choose Options" : "Add to Cart"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default OutfitCard;
