import { Heart, ShoppingCart, Star } from "lucide-react";
import { Link } from "react-router-dom";
import {
  getProductImage,
  getProductSlug,
  isProductAvailable,
} from "../../data/shopProducts.js";
import {
  formatCurrency,
  formatFixedNumber,
  parseOptionalNumber,
} from "../../lib/numberFormat.js";

function ShopProductCard({
  product,
  viewMode,
  isWishlisted,
  onToggleWishlist,
  onAddToCart,
}) {
  const isList = viewMode === "list";
  const isAvailable = isProductAvailable(product);
  const rating = parseOptionalNumber(product.rating);
  const price = parseOptionalNumber(product.price);
  const originalPrice = parseOptionalNumber(product.originalPrice);
  const priceUnavailable = price === null;
  const needsOptions = product.colors.length > 0 || product.sizes.length > 0;

  return (
    <article
      className={`group relative min-w-0 overflow-hidden rounded-[18px] border border-[#ead9ca] bg-[#fffaf6] shadow-[0_3px_10px_rgb(83_48_16/6%)] transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgb(83_48_16/12%)] ${
        isList ? "flex min-h-44 flex-row" : "flex flex-col"
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden bg-[#f7e8d9] ${
          isList ? "w-32 sm:w-44" : "aspect-[4/2.5] w-full"
        }`}
      >
        <Link
          to={`/product/${getProductSlug(product)}`}
          aria-label={`View ${product.name}`}
          className="block h-full w-full"
        >
          {getProductImage(product) ? (
            <img
              src={getProductImage(product)}
              alt={product.name}
              loading="lazy"
              className="h-full w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.04]"
            />
          ) : (
            <span className="grid h-full place-items-center text-xs text-[#694e35]">
              Product image unavailable
            </span>
          )}
        </Link>
        {!isAvailable && (
          <span className="absolute bottom-2 left-2 rounded-full bg-[#342113]/85 px-2.5 py-1 text-[10px] font-semibold text-white">
            Out of stock
          </span>
        )}
        <button
          type="button"
          aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${
            isWishlisted ? "from" : "to"
          } wishlist`}
          aria-pressed={isWishlisted}
          onClick={onToggleWishlist}
          className={`absolute right-2.5 top-2.5 grid h-9 w-9 place-items-center rounded-full border border-[#ead9ca] bg-white/95 shadow-sm transition-colors hover:bg-[#fff1dc] ${
            isWishlisted ? "text-[#a66b24]" : "text-[#593719]"
          }`}
        >
          <Heart
            size={18}
            fill={isWishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      <div
        className={`flex min-w-0 flex-1 flex-col ${
          isList ? "justify-center p-3 sm:p-5" : "p-3 sm:p-3.5"
        }`}
      >
        <h2 className="truncate text-[13px] font-bold leading-snug text-[#342113] sm:text-sm">
          <Link
            to={`/product/${getProductSlug(product)}`}
            className="transition-colors hover:text-[#a66b24]"
          >
          {product.name}
          </Link>
        </h2>
        {rating !== null && (
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#765b42]">
            <Star
              aria-hidden="true"
              size={13}
              fill="currentColor"
              className="text-[#c58d32]"
            />
            <span className="font-semibold text-[#4e3824]">
              {formatFixedNumber(rating, 1)}
            </span>
            {product.reviewCount !== null && (
              <span>({product.reviewCount})</span>
            )}
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <span className="text-sm font-extrabold text-[#382314]">
            {priceUnavailable
              ? "Price unavailable"
              : `PKR ${formatCurrency(price)}`}
          </span>
          {price !== null &&
            originalPrice !== null &&
            originalPrice > price && (
              <span className="text-[11px] text-[#927d69] line-through">
                PKR {formatCurrency(originalPrice)}
              </span>
            )}
        </div>
        {needsOptions ? (
          <Link
            to={`/product/${getProductSlug(product)}`}
            aria-label={`Choose size and color options for ${product.name}`}
            className={`mt-2.5 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-[#a66b24] px-3 text-xs font-bold text-white transition-colors hover:bg-[#87531b] ${
              !isAvailable ? "pointer-events-none opacity-60" : ""
            }`}
          >
            <ShoppingCart aria-hidden="true" size={15} />
            {priceUnavailable
              ? "Price unavailable"
              : isAvailable
                ? "Choose Options"
                : "Out of Stock"}
          </Link>
        ) : (
          <button
            type="button"
            aria-label={
              isAvailable
                ? `Add ${product.name} to cart`
                : priceUnavailable
                  ? `Price unavailable for ${product.name}`
                  : `${product.name} is out of stock`
            }
            onClick={onAddToCart}
            disabled={!isAvailable}
            className="mt-2.5 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-[#a66b24] px-3 text-xs font-bold text-white transition-colors hover:bg-[#87531b] disabled:cursor-not-allowed disabled:bg-[#b9aa99]"
          >
            <ShoppingCart aria-hidden="true" size={15} />
            {priceUnavailable
              ? "Price unavailable"
              : isAvailable
                ? "Add to Cart"
                : "Out of Stock"}
          </button>
        )}
      </div>
    </article>
  );
}

export default ShopProductCard;
