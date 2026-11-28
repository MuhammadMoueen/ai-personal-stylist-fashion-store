
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

const categoryImages = import.meta.glob(
  "../../assets/images/home/shopbycategory/*.webp",
  {
    eager: true,
    query: "?url",
    import: "default",
  }
);

const imageFiles = Object.entries(categoryImages).map(
  ([path, image]) => ({
    path,
    image,
    filename: path.split("/").pop().toLowerCase(),
  })
);

const categories = [
  {
    name: "Women",
    keywords: ["women", "woman", "female"],
    fallbackIndex: 0,
  },
  {
    name: "Men",
    keywords: ["men", "man", "male"],
    fallbackIndex: 1,
  },
  {
    name: "Ethnic",
    keywords: ["ethnic", "traditional", "desi"],
    fallbackIndex: 2,
  },
  {
    name: "Casual",
    keywords: ["casual", "hoodie"],
    fallbackIndex: 3,
  },
  {
    name: "Formal",
    keywords: ["formal", "suit"],
    fallbackIndex: 4,
  },
  {
    name: "Streetwear",
    keywords: ["streetwear", "street"],
    fallbackIndex: 5,
  },
  {
    name: "Accessories",
    keywords: ["accessories", "accessory", "bag"],
    fallbackIndex: 6,
  },
  {
    name: "Footwear",
    keywords: ["footwear", "shoes", "shoe"],
    fallbackIndex: 7,
  },
];

function getCategoryImage(category) {
  const matchedImage = imageFiles.find(({ filename }) =>
    category.keywords.some((keyword) =>
      filename.includes(keyword)
    )
  );

  if (matchedImage) {
    return matchedImage.image;
  }

  return imageFiles[category.fallbackIndex]?.image;
}

function ShopByCategory() {
  return (
    <section
      id="categories"
      className="w-full bg-[#fff9f2] py-8 sm:py-10 lg:py-11"
    >
      <div className="mx-auto w-full max-w-[1920px] px-5 sm:px-8 lg:px-14 xl:px-16">
        {/* Section Header */}
        <div className="mb-5 flex items-center justify-between gap-4 sm:mb-6">
          <h2
            className="font-display text-[24px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[28px] lg:text-[30px]"
          >
            Shop by Category
          </h2>

          <Link
            to="/categories"
            className="group inline-flex shrink-0 items-center gap-2 text-[11px] font-bold text-[#21170f] sm:text-[13px]"
          >
            <span>View All Categories</span>

            <ArrowRight
              size={17}
              className="transition-transform duration-200 group-hover:translate-x-1"
            />
          </Link>
        </div>

        {/* Category Cards */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-3 lg:grid-cols-8 lg:gap-2.5 xl:gap-3">
          {categories.map((category) => {
            const image = getCategoryImage(category);

            return (
              <Link
                key={category.name}
                to={`/categories/${category.name.toLowerCase()}`}
                className="group block min-w-0 overflow-hidden rounded-[14px] bg-[#f4e4d7] transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_5px_14px_rgba(80,45,20,0.12)]"
              >
                {/* Category Image */}
                <div className="relative aspect-[1.15/1] w-full overflow-hidden">
                  {image ? (
                    <img
                      src={image}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-sm text-[#593719]">
                      {category.name}
                    </div>
                  )}
                </div>

                {/* Category Name */}
                <div className="flex min-h-[38px] items-center justify-center px-1.5 py-2 sm:min-h-[40px]">
                  <span className="text-center text-[12px] font-bold leading-tight text-[#21170f] sm:text-[13px]">
                    {category.name}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ShopByCategory;
