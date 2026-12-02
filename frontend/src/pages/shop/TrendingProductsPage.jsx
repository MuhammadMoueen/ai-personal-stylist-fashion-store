import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Shirt } from "lucide-react";
import { Link } from "react-router-dom";
import TrendingProductCard from "../../components/shop/TrendingProductCard.jsx";
import { TRENDING_OUTFIT_ASSETS } from "../../data/trendingOutfitAssets.js";
import { mapCatalogProduct } from "../../data/catalogProducts.js";
import { apiRequest } from "../../lib/apiClient.js";

async function fetchTrendingProducts(signal) {
  const products = [];
  const visited = new Set();
  let next = "/products/?collection=trending-outfits";

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      products.push(...page);
      break;
    }
    if (!Array.isArray(page?.results)) {
      throw new Error("The product catalog returned an invalid response.");
    }
    products.push(...page.results);
    next = page.next;
  }

  return products.map(mapCatalogProduct);
}

function TrendingProductsPage() {
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      try {
        const products = await fetchTrendingProducts(controller.signal);
        if (!controller.signal.aborted) {
          setCatalogProducts(products);
          setError("");
        }
      } catch (loadError) {
        if (!controller.signal.aborted) setError(loadError.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, []);

  const products = useMemo(() => {
    const productsBySlug = new Map(
      catalogProducts.map((product) => [product.slug, product]),
    );
    return TRENDING_OUTFIT_ASSETS.map((asset) => {
      const product = productsBySlug.get(asset.slug);
      if (!product) return null;
      if (product.images.length) return product;

      return {
        ...product,
        images: [{ src: asset.src900, alt: asset.label }],
      };
    }).filter(Boolean);
  }, [catalogProducts]);

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#342113]">
      <div className="mx-auto w-full max-w-[1440px] px-5 py-9 sm:px-8 sm:py-12 lg:px-14">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#704316] transition hover:text-[#a66b24]"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Back to home
        </Link>

        <header className="mx-auto mb-7 max-w-2xl text-center sm:mb-9">
          <p className="mt-4 inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#9a6b2e]">
            <Shirt size={15} aria-hidden="true" />
            The latest edit
          </p>
          <h1 className="mt-2 font-display text-[28px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[36px]">
            Trending Products
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#694e35] sm:text-base">
            Shop the eight shirts featured in our wardrobe edit.
          </p>
        </header>

        {error && (
          <p
            role="alert"
            className="mx-auto mb-6 max-w-2xl rounded-xl border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm text-[#9a3f35]"
          >
            Trending products could not be loaded: {error}
          </p>
        )}

        {isLoading ? (
          <p role="status" className="py-16 text-center text-sm text-[#604a36]">
            Loading trending products...
          </p>
        ) : products.length > 0 ? (
          <>
            {products.length < TRENDING_OUTFIT_ASSETS.length && (
              <p
                role="status"
                className="mb-5 text-center text-xs text-[#765b42]"
              >
                {products.length} of {TRENDING_OUTFIT_ASSETS.length} trending
                shirts are currently published.
              </p>
            )}
            <section
              aria-label="Trending shirts"
              className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-5"
            >
              {products.map((product) => (
                <TrendingProductCard key={product.slug} product={product} />
              ))}
            </section>
          </>
        ) : (
          <section className="mx-auto max-w-2xl rounded-2xl border border-[#ead9ca] bg-white px-5 py-12 text-center shadow-sm">
            <Shirt
              size={36}
              className="mx-auto text-[#a66b24]"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-display text-xl font-bold text-[#302319]">
              No trending shirts are published yet
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#604a36]">
              Add products to the Trending Outfits collection and publish them
              in the existing product administration system.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}

export default TrendingProductsPage;
