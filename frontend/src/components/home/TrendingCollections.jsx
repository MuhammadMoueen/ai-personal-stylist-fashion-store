import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const collectionImages = import.meta.glob(
  "../../assets/images/home/trendingcollections/*.webp",
  {
    eager: true,
    query: "?url",
    import: "default",
  }
);

const imageFiles = Object.entries(collectionImages).map(([path, image]) => ({
  path,
  image,
  filename: path.split("/").pop().toLowerCase(),
}));

const collections = [
  {
    name: "Winter Collection",
    subtitle: "Stay warm in style",
    keywords: ["winter", "collection-winter"],
    fallbackIndex: 0,
    href: "/collections/winter",
  },
  {
    name: "Ethnic Collection",
    subtitle: "Traditional elegance\nfor every occasion",
    keywords: ["ethnic", "traditional", "desi"],
    fallbackIndex: 1,
    href: "/collections/ethnic",
  },
  {
    name: "Casual Collection",
    subtitle: "Everyday comfort\nwith a modern look",
    keywords: ["casual", "hoodie"],
    fallbackIndex: 2,
    href: "/collections/casual",
  },
];

function getCollectionImage(collection) {
  const match = imageFiles.find(({ filename }) =>
    collection.keywords.some((keyword) => filename.includes(keyword))
  );

  return match?.image ?? imageFiles[collection.fallbackIndex]?.image;
}

function TrendingCollections() {
  return (
    <section
      id="trending-collections"
      className="w-full bg-[#fff9f2] py-7 sm:py-8 lg:py-9"
    >
      <div className="mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-14 xl:px-16">
        {/* Section heading */}
        <div className="mb-4 flex items-center justify-between gap-4 sm:mb-5">
          <h2
            className="font-display text-[24px] font-bold leading-tight tracking-[-0.6px] text-[#21170f] sm:text-[28px] lg:text-[30px]"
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

        {/* Collection cards */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-3.5">
          {collections.map((collection, index) => {
            const image = getCollectionImage(collection);

            return (
              <article
                key={collection.name}
                className="group relative isolate min-h-[172px] overflow-hidden rounded-[18px] bg-[#e8d0ba] sm:min-h-[180px] lg:min-h-[190px]"
              >
                {/* Collection image */}
                {image && (
                  <img
                    src={image}
                    alt=""
                    loading="lazy"
                    className="absolute inset-0 -z-20 h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                  />
                )}

                {/* Soft overlay for readable text */}
                <div
                  className={`absolute inset-0 -z-10 ${
                    index === 0
                      ? "bg-gradient-to-r from-[#6f4b31]/75 via-[#8b6547]/45 to-transparent"
                      : "bg-gradient-to-r from-[#f2d9c4]/95 via-[#f2d9c4]/70 to-transparent"
                  }`}
                  aria-hidden="true"
                />

                {/* Card content */}
                <div className="flex h-full min-h-[172px] w-full flex-col items-start justify-center px-5 py-5 sm:min-h-[180px] sm:px-6 lg:min-h-[190px] lg:px-6">
                  <h3
                    className={`font-display max-w-[58%] text-[21px] font-bold leading-[1.12] tracking-[-0.5px] sm:text-[23px] ${
                      index === 0 ? "text-white" : "text-[#21170f]"
                    }`}
                  >
                    {collection.name}
                  </h3>

                  <p
                    className={`mt-2 max-w-[55%] whitespace-pre-line text-[12px] leading-[1.45] sm:text-[13px] ${
                      index === 0 ? "text-white/90" : "text-[#21170f]"
                    }`}
                  >
                    {collection.subtitle}
                  </p>

                  {/* Shop Now button on all three cards */}
                  <Link
                    to={collection.href}
                    className="mt-4 inline-flex h-8 items-center justify-center gap-2 rounded-full bg-[#fff9f2] px-4 text-[11px] font-bold text-[#3d2818] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white hover:shadow-md sm:h-9 sm:text-[12px]"
                  >
                    Shop Now
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default TrendingCollections;
