import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

async function fetchAllProducts(slug, signal) {
  const products = [];
  const visited = new Set();
  let next = `/products/?collection=${encodeURIComponent(slug)}`;

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      products.push(...page);
      break;
    }
    products.push(...(page.results || []));
    next = page.next;
  }

  return products;
}

function formatPrice(value) {
  const price = Number(value);
  return Number.isFinite(price)
    ? `PKR ${price.toLocaleString("en-PK")}`
    : "";
}

function CollectionProductsPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadCollection = async () => {
      setIsLoading(true);
      setError("");
      try {
        const [collectionResponse, productResults] = await Promise.all([
          apiRequest(`/collections/${encodeURIComponent(slug)}/`, {
            signal: controller.signal,
          }),
          fetchAllProducts(slug, controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setCollection(collectionResponse);
        setProducts(productResults);
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError.message || "This collection could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadCollection();
    return () => controller.abort();
  }, [slug]);

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-[50vh] flex-1 items-center justify-center bg-[#fffaf6] px-5 text-sm text-[#694e35]"
      >
        Loading collection...
      </main>
    );
  }

  if (error || !collection) {
    return (
      <main className="flex min-h-[50vh] flex-1 flex-col items-center justify-center bg-[#fffaf6] px-5 text-center">
        <p role="alert" className="text-sm font-semibold text-[#9a3f35]">
          {error || "This collection is unavailable."}
        </p>
        <Link
          to="/#trending-collections"
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#704316] px-5 text-sm font-bold text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to collections
        </Link>
      </main>
    );
  }

  const banner = resolveMediaUrl(collection.banner);

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#342113]">
      <section className="relative isolate flex min-h-[190px] items-center overflow-hidden bg-[#f2dfca] px-5 py-10 sm:min-h-[230px] sm:px-8 lg:px-14">
        {banner && (
          <img
            src={banner}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff5e8]/95 via-[#fff1e0]/80 to-[#fff1e0]/20"
        />
        <div className="mx-auto w-full max-w-[1360px]">
          <Link
            to="/#trending-collections"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#704316]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            All collections
          </Link>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#302319] sm:text-4xl">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#604f40]">
              {collection.description}
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="collection-products-heading"
        className="mx-auto w-full max-w-[1360px] px-5 py-8 sm:px-8 sm:py-10 lg:px-14"
      >
        <h2
          id="collection-products-heading"
          className="font-display text-xl font-bold text-[#302319] sm:text-2xl"
        >
          {collection.name} Products
        </h2>
        {products.length === 0 ? (
          <p className="mt-6 rounded-[14px] border border-[#eadbc8] bg-white px-4 py-8 text-center text-sm text-[#694e35]">
            No products have been assigned to this collection yet.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((product) => {
              const image = resolveMediaUrl(product.images?.[0]?.image);
              return (
                <article
                  key={product.id}
                  className="overflow-hidden rounded-[16px] border border-[#ead9ca] bg-white shadow-[0_3px_10px_rgb(83_48_16/6%)]"
                >
                  <Link
                    to={`/product/${product.slug}`}
                    aria-label={`View ${product.name}`}
                    className="block aspect-[4/3] bg-[#f7e8d9]"
                  >
                    {image ? (
                      <img
                        src={image}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="grid h-full w-full place-items-center text-xs text-[#8b765f]">
                        No image
                      </span>
                    )}
                  </Link>
                  <div className="p-3 sm:p-4">
                    <h3 className="truncate text-sm font-bold text-[#342113]">
                      <Link
                        to={`/product/${product.slug}`}
                        className="hover:text-[#a66b24]"
                      >
                        {product.name}
                      </Link>
                    </h3>
                    <p className="mt-2 text-sm font-extrabold text-[#704316]">
                      {formatPrice(product.effective_price)}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default CollectionProductsPage;
