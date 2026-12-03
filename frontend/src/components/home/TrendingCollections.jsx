import { useEffect, useState } from "react";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { apiRequest } from "../../lib/apiClient.js";
import casualBanner from "../../assets/images/home/trendingcollections/Casual Collection banner image.webp";
import ethnicBanner from "../../assets/images/home/trendingcollections/Ethnic Collection banner image.webp";
import winterBanner from "../../assets/images/home/trendingcollections/Winter Collection banner image.webp";

const featuredCollections = [
  {
    slug: "winter-collection",
    description: "Stay warm in style",
    image: winterBanner,
  },
  {
    slug: "ethnic-collection",
    description: "Traditional elegance for every occasion",
    image: ethnicBanner,
  },
  {
    slug: "casual-collection",
    description: "Everyday comfort with a modern look",
    image: casualBanner,
  },
];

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

function TrendingCollections() {
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    const loadCollections = async () => {
      try {
        const availableCollections = await fetchAll(
          "/collections/?is_active=true",
          controller.signal,
        );
        const collectionsBySlug = new Map(
          availableCollections.map((collection) => [collection.slug, collection]),
        );
        const featured = featuredCollections.map((item) => {
          const collection = collectionsBySlug.get(item.slug);
          if (!collection) {
            throw new Error(
              `The ${item.slug.replaceAll("-", " ")} is not available.`,
            );
          }
          return { ...collection, ...item };
        });

        if (!controller.signal.aborted) {
          setCollections(featured);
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
            className="font-display text-[20px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[24px] lg:text-[28px]"
          >
            Trending Collections
          </h2>

          <Link
            to="/collections"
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
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3.5">
            {collections.map((collection) => {
              const isWinter = collection.slug === "winter-collection";
              return (
                <article
                  key={collection.id}
                  className="group relative isolate aspect-[2.65/1] min-w-0 overflow-hidden rounded-[12px] bg-[#f2d9c4] shadow-[0_3px_10px_rgb(83_48_16/6%)]"
                >
                  <img
                    src={collection.image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-20 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 -z-10 ${
                      isWinter
                        ? "bg-gradient-to-r from-[#6f4b31]/80 via-[#8b6547]/45 to-transparent"
                        : "bg-gradient-to-r from-[#f2d9c4]/95 via-[#f2d9c4]/65 to-transparent"
                    }`}
                  />
                  <div className="flex h-full w-[62%] flex-col items-start justify-center px-3 py-2 sm:px-4 lg:px-5">
                    <h3
                      className={`font-display text-[15px] font-bold leading-tight sm:text-[17px] lg:text-[19px] ${
                        isWinter ? "text-white" : "text-[#21170f]"
                      }`}
                    >
                      {collection.name}
                    </h3>
                    <p
                      className={`mt-1 max-w-[220px] text-[10px] leading-[1.35] sm:text-[11px] lg:text-[12px] ${
                        isWinter ? "text-white/90" : "text-[#21170f]"
                      }`}
                    >
                      {collection.description}
                    </p>
                    <Link
                      to={`/collections/${collection.slug}`}
                      className="mt-2 inline-flex h-7 items-center justify-center gap-1.5 rounded-full bg-[#fff9f2] px-3 text-[10px] font-bold text-[#3d2818] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:mt-3 sm:h-8 sm:px-3.5 sm:text-[11px]"
                    >
                      Shop Now
                      <ArrowRight size={13} aria-hidden="true" />
                    </Link>
                  </div>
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
