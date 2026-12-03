import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";
import casualBanner from "../../assets/images/home/trendingcollections/Casual Collection banner image.webp";
import ethnicBanner from "../../assets/images/home/trendingcollections/Ethnic Collection banner image.webp";
import winterBanner from "../../assets/images/home/trendingcollections/Winter Collection banner image.webp";

const collectionImages = {
  "winter-collection": winterBanner,
  "ethnic-collection": ethnicBanner,
  "casual-collection": casualBanner,
};

async function fetchAllCollections(signal) {
  const collections = [];
  const visited = new Set();
  let next = "/collections/?is_active=true";

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      collections.push(...page);
      break;
    }
    if (!Array.isArray(page?.results)) {
      throw new Error("The collections list returned an invalid response.");
    }
    collections.push(...page.results);
    next = page.next;
  }

  return collections;
}

function CollectionsPage() {
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchAllCollections(controller.signal)
      .then((results) => {
        if (!controller.signal.aborted) {
          setCollections(results);
          setError("");
        }
      })
      .catch((loadError) => {
        if (!controller.signal.aborted) {
          setError(loadError.message || "Collections could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, []);

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#342113]">
      <section
        aria-labelledby="collections-heading"
        aria-busy={isLoading}
        className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 sm:py-10 lg:px-14"
      >
        <h1
          id="collections-heading"
          className="font-display text-2xl font-bold text-[#302319] sm:text-3xl"
        >
          All Collections
        </h1>
        <p className="mt-2 text-sm text-[#604f40]">
          Explore the latest collections from AI Fashion.
        </p>

        {isLoading ? (
          <p role="status" className="py-12 text-center text-sm text-[#694e35]">
            Loading collections...
          </p>
        ) : error ? (
          <p
            role="alert"
            className="mt-6 rounded-[12px] border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm font-semibold text-[#9a3f35]"
          >
            {error}
          </p>
        ) : collections.length === 0 ? (
          <p className="py-12 text-center text-sm text-[#694e35]">
            No active collections are available.
          </p>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((collection) => {
              const image =
                collectionImages[collection.slug] ||
                resolveMediaUrl(collection.banner);
              return (
                <article
                  key={collection.id}
                  className="group relative isolate flex min-h-[180px] flex-col justify-end overflow-hidden rounded-[16px] border border-[#ead9ca] bg-[#f2d9c4] p-5 shadow-[0_3px_10px_rgb(83_48_16/6%)]"
                >
                  {image && (
                    <img
                      src={image}
                      alt=""
                      loading="lazy"
                      className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 -z-10 bg-gradient-to-r from-[#f2d9c4]/95 via-[#f2d9c4]/75 to-transparent"
                  />
                  <h2 className="font-display text-xl font-bold text-[#21170f]">
                    {collection.name}
                  </h2>
                  {collection.description && (
                    <p className="mt-1 max-w-[280px] text-sm text-[#21170f]">
                      {collection.description}
                    </p>
                  )}
                  <Link
                    to={`/collections/${collection.slug}`}
                    className="mt-3 inline-flex h-9 w-fit items-center justify-center gap-2 rounded-full bg-[#fff9f2] px-4 text-xs font-bold text-[#3d2818] shadow-sm transition-colors hover:bg-white"
                  >
                    Shop Now
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default CollectionsPage;
