import { useEffect, useState } from "react";
import { Heart, ShoppingBag, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useShopState } from "../../context/useShopState.js";
import {
  getProductImage,
  getProductSlug,
} from "../../data/shopProducts.js";
import { mapCatalogProduct } from "../../data/catalogProducts.js";
import { apiRequest } from "../../lib/apiClient.js";
import { formatCurrency } from "../../lib/numberFormat.js";

function WishlistPage() {
  const { toggleWishlist, wishlistIds } = useShopState();
  const wishlistKey = [...wishlistIds].sort().join("|");
  const [catalogState, setCatalogState] = useState({
    key: "",
    products: [],
    error: "",
  });
  const catalogProducts =
    catalogState.key === wishlistKey ? catalogState.products : [];
  const catalogError =
    catalogState.key === wishlistKey ? catalogState.error : "";
  const isLoadingCatalog = Boolean(
    wishlistKey && catalogState.key !== wishlistKey,
  );

  useEffect(() => {
    if (!wishlistKey) return undefined;

    const controller = new AbortController();
    const loadCatalogProducts = async () => {
      const results = await Promise.allSettled(
        wishlistKey.split("|").map(async (productId) => {
          if (productId.startsWith("catalog:")) {
            const slug = productId.slice("catalog:".length);
            return mapCatalogProduct(
              await apiRequest(`/products/${encodeURIComponent(slug)}/`, {
                signal: controller.signal,
              }),
            );
          }
          const response = await apiRequest(
            `/products/?legacy_id=${encodeURIComponent(productId)}`,
            { signal: controller.signal },
          );
          const products = Array.isArray(response)
            ? response
            : response.results || [];
          const product = products.find((item) => item.legacy_id === productId);
          if (!product) throw new Error(`Saved product "${productId}" was not found.`);
          return mapCatalogProduct(product);
        }),
      );
      if (controller.signal.aborted) return;

      const loadedProducts = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const errors = results
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason.message);
      setCatalogState({
        key: wishlistKey,
        products: loadedProducts,
        error: errors.join(" "),
      });
    };

    void loadCatalogProducts();
    return () => controller.abort();
  }, [wishlistKey]);

  const products = catalogProducts;

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#21170f]">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#815323]">
          Saved for later
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#2d1c11]">
          My Wishlist
        </h1>

        {catalogError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm text-[#9a3f35]"
          >
            Some catalog wishlist products could not be loaded: {catalogError}
          </p>
        )}

        {isLoadingCatalog && (
          <p role="status" className="mt-5 text-sm text-[#604a36]">
            Loading saved catalog products...
          </p>
        )}

        {!isLoadingCatalog && products.length === 0 ? (
          <section className="mt-6 rounded-2xl border border-[#ead9ca] bg-[#fffaf6] px-5 py-12 text-center shadow-sm">
            <Heart
              size={38}
              className="mx-auto text-[#a66b24]"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-display text-xl font-bold text-[#302319]">
              Your wishlist is empty
            </h2>
            <p className="mt-1 text-sm text-[#604a36]">
              Save pieces you love and find them here later.
            </p>
            <Link
              to="/products"
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full bg-[#704316] px-5 text-sm font-semibold text-white transition hover:bg-[#8a5827]"
            >
              Explore products
            </Link>
          </section>
        ) : (
          <section
            aria-label="Wishlisted products"
            className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4"
          >
            {products.map((product) => (
              <article
                key={product.id}
                className="group min-w-0 overflow-hidden rounded-2xl border border-[#ead9ca] bg-[#fffaf6] shadow-[0_3px_10px_rgba(83,48,16,0.05)] transition hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(83,48,16,0.12)]"
              >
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
                      className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product.id)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="absolute right-2 top-2 grid h-9 w-9 place-items-center rounded-full border border-[#ead9ca] bg-white/95 text-[#a66b24] shadow-sm transition hover:bg-[#fff1dc]"
                  >
                    <X size={17} aria-hidden="true" />
                  </button>
                </div>
                <div className="p-3 sm:p-4">
                  <Link
                    to={`/product/${getProductSlug(product)}`}
                    className="block truncate text-sm font-bold text-[#302319] transition hover:text-[#a66b24]"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-1 text-sm font-extrabold text-[#805315]">
                    {formatCurrency(product.price)}
                  </p>
                  <Link
                    to={`/product/${getProductSlug(product)}`}
                    className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full bg-[#a66b24] px-3 text-xs font-bold text-white transition hover:bg-[#87531b]"
                  >
                    <ShoppingBag size={15} aria-hidden="true" />
                    View product
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}

export default WishlistPage;
