import { useEffect, useState } from "react";
import { ArrowRight, Heart } from "lucide-react";
import { Link } from "react-router-dom";
import { useShopState } from "../../context/useShopState.js";
import {
  getProductImage,
  getProductSlug,
  isProductAvailable,
} from "../../data/shopProducts.js";
import { mapCatalogProduct, fetchAllCatalogProducts } from "../../data/catalogProducts.js";
import { formatCurrency } from "../../lib/numberFormat.js";

function FeaturedProducts() {
  const [integrationStatus, setIntegrationStatus] = useState("");
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const { toggleWishlist, wishlistIds } = useShopState();

  useEffect(() => {
    const controller = new AbortController();
    const loadFeaturedProducts = async () => {
      try {
        const products = await fetchAllCatalogProducts(
          "/products/?featured=true&ordering=featured_position",
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setFeaturedProducts(products.map(mapCatalogProduct));
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.message || "Featured products could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadFeaturedProducts();
    return () => controller.abort();
  }, []);

  const handleToggleWishlist = (product) => {
    if (!toggleWishlist(product.id)) {
      setIntegrationStatus(`${product.name} could not be added to your wishlist.`);
      return;
    }

    setIntegrationStatus(
      wishlistIds.has(product.id)
        ? `${product.name} removed from your wishlist.`
        : `${product.name} added to your wishlist.`,
    );
  };

  return (
    <section
      id="featured-products"
      className="w-full bg-[#fff9f2] py-8 sm:py-10"
    >
      <div className="mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-14 xl:px-16">
        <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
          <h2 className="font-display text-[24px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[28px] lg:text-[30px]">
            Featured Products
          </h2>

          <Link
            to="/products"
            className="group inline-flex shrink-0 items-center gap-2 text-[11px] font-bold text-[#21170f]"
          >
            <span>View All Products</span>
            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </Link>
        </div>

        {isLoading ? (
          <p role="status" className="py-8 text-center text-sm text-[#694e35]">
            Loading featured products...
          </p>
        ) : loadError ? (
          <p role="alert" className="rounded-xl border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm text-[#9a3f35]">
            {loadError}
          </p>
        ) : featuredProducts.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6 lg:gap-4">
          {featuredProducts.map((product) => {
            const isWishlisted = wishlistIds.has(product.id);
            const image = getProductImage(product);

            return (
              <article
                key={product.id}
                className="group relative min-w-0 overflow-hidden rounded-[16px] border border-[#ead9ca] bg-[#f8e9dc] shadow-[0_2px_5px_rgba(80,45,20,0.05)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_8px_20px_rgba(80,45,20,0.12)]"
              >
                <Link
                  to={`/product/${getProductSlug(product)}`}
                  aria-label={`View ${product.name}`}
                  className="relative block aspect-[4/4.5] overflow-hidden"
                >
                  {image ? (
                    <img
                      src={image}
                      alt={product.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <span className="grid h-full place-items-center text-xs text-[#694e35]">
                      Product image unavailable
                    </span>
                  )}
                </Link>

                <button
                  type="button"
                  aria-label={`${isWishlisted ? "Remove" : "Add"} ${product.name} ${
                    isWishlisted ? "from" : "to"
                  } wishlist`}
                  aria-pressed={isWishlisted}
                  onClick={() => handleToggleWishlist(product)}
                  className={`absolute right-2.5 top-2.5 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-sm transition-colors hover:bg-[#593719] hover:text-white ${
                    isWishlisted ? "text-[#a66b24]" : "text-[#3d2818]"
                  }`}
                >
                  <Heart
                    size={19}
                    strokeWidth={2}
                    fill={isWishlisted ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </button>

                <div className="flex min-h-[66px] items-center justify-between gap-2 bg-[#fff5eb] px-3 py-2.5">
                  <div className="min-w-0">
                    <Link
                      to={`/product/${getProductSlug(product)}`}
                      className="block truncate text-[12px] font-semibold leading-tight text-[#21170f] hover:text-[#a66b24] sm:text-[13px]"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-[13px] font-bold leading-tight text-[#21170f] sm:text-[14px]">
                      {formatCurrency(product.price)}
                    </p>
                  </div>

                  <Link
                    to={`/product/${getProductSlug(product)}`}
                    aria-label={`Choose options for ${product.name}`}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#593719] text-white transition-colors hover:bg-[#754c2a] ${
                      !isProductAvailable(product)
                        ? "pointer-events-none opacity-50"
                        : ""
                    }`}
                  >
                    <ArrowRight size={17} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
        ) : (
          <p className="py-8 text-center text-sm text-[#694e35]">
            No featured products are available right now.
          </p>
        )}

        {integrationStatus && (
          <p role="status" className="mt-4 text-sm text-[#593719]">
            {integrationStatus}
          </p>
        )}
      </div>
    </section>
  );
}

export default FeaturedProducts;
