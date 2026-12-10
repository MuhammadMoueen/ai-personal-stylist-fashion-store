import { useState } from "react";
import { Heart, ShoppingCart } from "lucide-react";
import { Link } from "react-router-dom";
import { getProductImage, getProductSlug } from "../../data/shopProducts.js";
import { useShopState } from "../../context/useShopState.js";
import { formatCurrency } from "../../lib/numberFormat.js";

function TrendingProductCard({ product }) {
  const {
    addCatalogItemToCart,
    toggleWishlist,
    wishlistIds,
  } = useShopState();
  const [selectedSize, setSelectedSize] = useState(product.sizes[0] || "");
  const [selectedColor, setSelectedColor] = useState(product.colors[0] || "");
  const [feedback, setFeedback] = useState("");
  const [isAdding, setIsAdding] = useState(false);

  const activeVariants = product.variants || [];
  const selectedVariant = activeVariants.find(
    (variant) =>
      (!variant.size ||
        variant.size.toLowerCase() === selectedSize.toLowerCase()) &&
      (!variant.color ||
        variant.color.toLowerCase() === selectedColor.toLowerCase()),
  );
  const isWishlisted = wishlistIds.has(product.id);
  const isAvailable =
    product.stock.available &&
    (!activeVariants.length || Boolean(selectedVariant?.stock_quantity));

  const handleAddToCart = async () => {
    if (product.sizes.length && !selectedSize) {
      setFeedback("Choose a size before adding this shirt to your cart.");
      return;
    }
    if (product.colors.length && !selectedColor) {
      setFeedback("Choose a color before adding this shirt to your cart.");
      return;
    }
    if (activeVariants.length && !selectedVariant) {
      setFeedback("That size and color combination is unavailable.");
      return;
    }

    setIsAdding(true);
    setFeedback("");
    try {
      await addCatalogItemToCart({
        product_id: product.catalogId,
        variant_id: selectedVariant?.id ?? null,
        size: selectedSize,
        color: selectedColor,
        quantity: 1,
      });
      setFeedback(`${product.name} added to your cart.`);
    } catch (error) {
      setFeedback(error.message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleWishlist = () => {
    const changed = toggleWishlist(product.id);
    setFeedback(
      changed
        ? isWishlisted
          ? `${product.name} removed from your wishlist.`
          : `${product.name} added to your wishlist.`
        : `${product.name} could not be added to your wishlist.`,
    );
  };

  return (
    <article className="group relative flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-[#ead9ca] bg-[#fffaf6] shadow-[0_3px_10px_rgba(83,48,16,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_12px_28px_rgba(83,48,16,0.12)]">
      <div className="relative aspect-[4/4.5] overflow-hidden bg-[#f7e8d9]">
        <Link
          to={`/product/${getProductSlug(product)}`}
          aria-label={`View ${product.name}`}
          className="block h-full w-full"
        >
          <img
            src={getProductImage(product)}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.03] sm:p-3"
          />
        </Link>
        <button
          type="button"
          aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${
            isWishlisted ? "from" : "to"
          } wishlist`}
          aria-pressed={isWishlisted}
          onClick={handleToggleWishlist}
          className={`absolute right-2.5 top-2.5 grid h-10 w-10 place-items-center rounded-full border border-[#ead9ca] bg-white/95 shadow-sm transition-colors hover:bg-[#fff1dc] ${
            isWishlisted ? "text-[#a66b24]" : "text-[#593719]"
          }`}
        >
          <Heart
            size={19}
            fill={isWishlisted ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-3.5 sm:p-4">
        <h2 className="min-h-10 text-sm font-bold leading-snug text-[#342113] sm:text-[15px]">
          <Link
            to={`/product/${getProductSlug(product)}`}
            className="transition-colors hover:text-[#a66b24]"
          >
            {product.name}
          </Link>
        </h2>
        <p className="mt-1 text-[15px] font-extrabold text-[#382314]">
          {formatCurrency(product.price)}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          {product.colors.length > 0 && (
            <label className="min-w-0 text-[10px] font-bold text-[#604a36]">
              Color
              <select
                value={selectedColor}
                onChange={(event) => setSelectedColor(event.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px] font-medium"
              >
                {product.colors.map((color) => (
                  <option key={color} value={color}>
                    {color}
                  </option>
                ))}
              </select>
            </label>
          )}
          {product.sizes.length > 0 && (
            <label className="min-w-0 text-[10px] font-bold text-[#604a36]">
              Size
              <select
                value={selectedSize}
                onChange={(event) => setSelectedSize(event.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px] font-medium"
              >
                {product.sizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>

        <div className="mt-auto grid gap-2 pt-3">
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={!isAvailable || isAdding}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#a66b24] px-3 text-xs font-bold text-white transition-colors hover:bg-[#87531b] disabled:cursor-not-allowed disabled:bg-[#b9aa99]"
          >
            <ShoppingCart size={15} aria-hidden="true" />
            {isAdding ? "Adding..." : isAvailable ? "Add to Cart" : "Out of Stock"}
          </button>
          <Link
            to={`/product/${getProductSlug(product)}`}
            className="inline-flex min-h-9 items-center justify-center rounded-full border border-[#cba775] px-3 text-xs font-bold text-[#704316] transition-colors hover:bg-[#fff1dc]"
          >
            View Product Details
          </Link>
        </div>
        {feedback && (
          <p role="status" className="mt-2 text-[11px] leading-relaxed text-[#704316]">
            {feedback}
          </p>
        )}
      </div>
    </article>
  );
}

export default TrendingProductCard;
