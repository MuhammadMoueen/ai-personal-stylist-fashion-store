import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

const collectionImages = import.meta.glob(
  "../../assets/images/home/trendingcollections/*.webp",
  {
    eager: true,
    query: "?url",
    import: "default",
  },
);

const imageFiles = Object.entries(collectionImages).map(([path, image]) => ({
  image,
  filename: path.split("/").pop().toLowerCase(),
}));

async function fetchAll(path, signal) {
  const results = [];
  const visited = new Set();
  let next = path;

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      results.push(...page);
      break;
    }
    results.push(...(page.results || []));
    next = page.next;
  }

  return results;
}

function getFallbackImage(slug) {
  const keywords = slug.toLowerCase().split("-").filter(Boolean);
  return imageFiles.find(({ filename }) =>
    keywords.some((keyword) => filename.includes(keyword)),
  )?.image;
}

function formatPrice(value) {
  const price = Number(value);
  return Number.isFinite(price)
    ? `PKR ${price.toLocaleString("en-PK")}`
    : "";
}

function TrendingCollections() {
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadCollections = async () => {
      try {
        const availableCollections = (
          await fetchAll("/collections/?is_active=true", controller.signal)
        ).filter((collection) => collection.slug !== "trending-outfits");

        const populatedCollections = await Promise.all(
          availableCollections.map(async (collection) => {
            const productResponse = await apiRequest(
              `/products/?collection=${encodeURIComponent(collection.slug)}`,
              { signal: controller.signal },
            );
            const products = Array.isArray(productResponse)
              ? productResponse
              : productResponse.results || [];

            return {
              ...collection,
              products: products.slice(0, 3).map((product) => ({
                ...product,
                image: resolveMediaUrl(product.images?.[0]?.image),
              })),
            };
          }),
        );

        if (!controller.signal.aborted) {
          setCollections(populatedCollections);
          setError("");
        }
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError.message || "Collections could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadCollections();
    return () => controller.abort();
  }, []);

  return (
    <section
      id="trending-collections"
      aria-labelledby="trending-collections-heading"
      aria-busy={isLoading}
      className="w-full bg-[#fff9f2] py-7 sm:py-8 lg:py-9"
    >
      <div className="mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-14 xl:px-16">
        <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
          <h2
            id="trending-collections-heading"
            className="font-display text-[24px] font-bold leading-tight tracking-[-0.6px] text-[#21170f] sm:text-[28px] lg:text-[30px]"
          >
            Trending Collections
          </h2>

          <Link
            to="/#trending-collections"
            className="group inline-flex shrink-0 items-center gap-2 text-[11px] font-bold text-[#21170f] sm:text-[13px]"
          >
            <span>View Collections</span>
            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
              aria-hidden="true"
            />
          </Link>
        </div>

        {isLoading ? (
          <p role="status" className="py-8 text-center text-sm text-[#694e35]">
            Loading collections...
          </p>
        ) : error ? (
          <p
            role="alert"
            className="rounded-[12px] border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm font-semibold text-[#9a3f35]"
          >
            {error}
          </p>
        ) : collections.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#694e35]">
            No active collections are available.
          </p>
        ) : (
          <div className="grid grid-cols-1 items-start gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3.5">
            {collections.map((collection) => {
              const image =
                resolveMediaUrl(collection.banner) ||
                getFallbackImage(collection.slug);
              const products = collection.products;
              const isWinter = collection.slug.includes("winter");

              return (
                <article
                  key={collection.id}
                  className="min-w-0 overflow-hidden rounded-[18px] border border-[#ead9ca] bg-[#fffaf6] shadow-[0_3px_10px_rgb(83_48_16/6%)]"
                >
                  <div className="group relative isolate min-h-[172px] overflow-hidden bg-[#e8d0ba] sm:min-h-[180px] lg:min-h-[190px]">
                    {image && (
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        className="absolute inset-0 -z-20 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                      />
                    )}
                    <div
                      className={`absolute inset-0 -z-10 ${
                        isWinter
                          ? "bg-gradient-to-r from-[#6f4b31]/75 via-[#8b6547]/45 to-transparent"
                          : "bg-gradient-to-r from-[#f2d9c4]/95 via-[#f2d9c4]/70 to-transparent"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex min-h-[172px] w-full flex-col items-start justify-center px-5 py-5 sm:min-h-[180px] sm:px-6 lg:min-h-[190px] lg:px-6">
                      <h3
                        className={`font-display max-w-[75%] text-[21px] font-bold leading-[1.12] tracking-[-0.5px] sm:text-[23px] ${
                          isWinter ? "text-white" : "text-[#21170f]"
                        }`}
                      >
                        {collection.name}
                      </h3>
                      <p
                        className={`mt-2 max-w-[70%] whitespace-pre-line text-[12px] leading-[1.45] sm:text-[13px] ${
                          isWinter ? "text-white/90" : "text-[#21170f]"
                        }`}
                      >
                        {collection.description}
                      </p>
                      <Link
                        to={`/collections/${collection.slug}`}
                        className="mt-4 inline-flex h-8 items-center justify-center gap-2 rounded-full bg-[#fff9f2] px-4 text-[11px] font-bold text-[#3d2818] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:h-9 sm:text-[12px]"
                      >
                        Shop Now
                        <ArrowRight size={14} aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  {products.length > 0 && (
                    <ul
                      aria-label={`${collection.name} products`}
                      className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2"
                    >
                      {products.map((product) => (
                        <li key={product.id} className="min-w-0">
                          <Link
                            to={`/product/${product.slug}`}
                            className="flex min-h-[72px] items-center gap-3 rounded-[11px] border border-[#f0e5d8] bg-white p-2 transition-colors hover:bg-[#fff5e8]"
                          >
                            {product.image ? (
                              <img
                                src={product.image}
                                alt=""
                                loading="lazy"
                                className="h-14 w-12 shrink-0 rounded-[7px] bg-[#f7eee4] object-contain"
                              />
                            ) : (
                              <span
                                aria-hidden="true"
                                className="h-14 w-12 shrink-0 rounded-[7px] bg-[#f7eee4]"
                              />
                            )}
                            <span className="min-w-0">
                              <span className="block truncate text-[11px] font-bold text-[#3d2818]">
                                {product.name}
                              </span>
                              <span className="mt-1 block text-[10px] font-semibold text-[#78502e]">
                                {formatPrice(product.effective_price)}
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export default TrendingCollections;
