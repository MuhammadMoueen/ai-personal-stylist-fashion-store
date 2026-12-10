import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlignJustify,
  BriefcaseBusiness,
  Check,
  ChevronDown,
  Flower2,
  Footprints,
  Grid2X2,
  Layers3,
  Plus,
  Search,
  Shirt,
  ShoppingBag,
  SlidersHorizontal,
  Sparkles,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import heroBackground from "../../assets/media/Hero Background.webp";
import heroPicture from "../../assets/media/Hero Picture.webp";
import ShopProductCard from "../../components/shop/ShopProductCard.jsx";
import { useShopState } from "../../context/useShopState.js";
import { useAuth } from "../../context/useAuth.js";
import { fetchAllCatalogProducts, mapCatalogProduct } from "../../data/catalogProducts.js";
import { isProductAvailable } from "../../data/shopProducts.js";

const MIN_PRICE = 0;
const MAX_PRICE = 20000;
const PRICE_STEP = 500;

const categoryIcons = {
  All: Grid2X2,
  Men: UserRound,
  Women: UserRound,
  Tops: Shirt,
  Bottoms: Layers3,
  Outerwear: BriefcaseBusiness,
  Ethnic: Flower2,
  Casual: Sparkles,
  Formal: BriefcaseBusiness,
  Footwear: Footprints,
  Accessories: ShoppingBag,
  "New Arrivals": Sparkles,
};

const colorSwatches = {
  Beige: "#d6bb93",
  Black: "#211c19",
  Blue: "#3d6991",
  Burgundy: "#762d41",
  Brown: "#81512f",
  Cream: "#f3e5ce",
  Gold: "#c79a39",
  Gray: "#8b8985",
  Grey: "#8b8985",
  Green: "#4e7656",
  Navy: "#273c5b",
  Olive: "#68734b",
  Red: "#a6332b",
  Tan: "#bf8a54",
  White: "#fff",
};

function FilterSection({ title, children }) {
  return (
    <fieldset className="border-b border-[#eee2d5] py-3 last:border-b-0">
      <legend className="mb-2 w-full text-[12px] font-bold text-[#3d2818]">
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function CheckOption({ label, checked, onChange }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-0.5 text-[12px] text-[#584330]">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="h-3.5 w-3.5 rounded border-[#cdb99f] accent-[#a66b24]"
      />
      <span>{label}</span>
    </label>
  );
}

function ShopAllProducts({ initialSearch = "", initialCategory = "All" }) {
  const navigate = useNavigate();
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectedGenders, setSelectedGenders] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState([]);
  const [selectedColors, setSelectedColors] = useState([]);
  const [showMoreColors, setShowMoreColors] = useState(false);
  const [showMoreCategories, setShowMoreCategories] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [viewMode, setViewMode] = useState("grid");
  const [searchValue, setSearchValue] = useState(initialSearch);
  const [sortOrder, setSortOrder] = useState("newest");
  const [minPrice, setMinPrice] = useState(MIN_PRICE);
  const [maxPrice, setMaxPrice] = useState(null);

  const {
    addCatalogItemToCart,
    addToCart,
    toggleWishlist,
    wishlistIds,
  } = useShopState();
  const { user } = useAuth();
  const [notification, setNotification] = useState("");
  const notificationTimer = useRef(null);
  const availableMaxPrice = useMemo(
    () =>
      Math.max(
        MAX_PRICE,
        Math.ceil(
          Math.max(...products.map((product) => product.price), MAX_PRICE) /
            PRICE_STEP,
        ) * PRICE_STEP,
      ),
    [products],
  );
  const effectiveMaxPrice = maxPrice ?? availableMaxPrice;

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      try {
        const params = new URLSearchParams();
        if (searchValue.trim()) params.set("search", searchValue.trim());
        if (minPrice > MIN_PRICE) params.set("min_price", String(minPrice));
        if (effectiveMaxPrice < availableMaxPrice) {
          params.set("max_price", String(effectiveMaxPrice));
        }
        if (selectedCategories.length === 1) {
          params.set("category", selectedCategories[0]);
        } else if (
          activeCategory !== "All" &&
          ["Men", "Women", "Men's T-Shirts", "Women's Shirts", "Accessories"].includes(activeCategory)
        ) {
          if (activeCategory === "Men" || activeCategory === "Women") {
            params.set("gender", activeCategory);
          } else if (
            activeCategory === "Men's T-Shirts" ||
            activeCategory === "Women's Shirts"
          ) {
            params.set("category", activeCategory);
          } else {
            params.set("category", activeCategory);
          }
        } else if (
          activeCategory !== "All" &&
          ["Casual", "Formal", "New Arrivals"].includes(activeCategory) === false &&
          ["Tops", "Bottoms", "Outerwear", "Ethnic", "Footwear", "Accessories"].includes(activeCategory)
        ) {
          params.set("department", activeCategory);
        } else if (
          activeCategory !== "All" &&
          ["Casual", "Formal", "New Arrivals"].includes(activeCategory) === false
        ) {
          params.set("category", activeCategory);
        }
        if (selectedGenders.length === 1) {
          params.set("gender", selectedGenders[0]);
        }
        if (selectedSizes.length === 1) params.set("size", selectedSizes[0]);
        if (selectedColors.length === 1) params.set("color", selectedColors[0]);
        if (sortOrder === "price-low") params.set("ordering", "regular_price");
        if (sortOrder === "price-high") params.set("ordering", "-regular_price");
        if (sortOrder === "popular") params.set("ordering", "-featured_position");
        if (sortOrder === "newest") params.set("ordering", "-created_at");
        const query = params.toString();
        const catalogProducts = await fetchAllCatalogProducts(
          `/products/${query ? `?${query}` : ""}`,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setProducts(catalogProducts.map(mapCatalogProduct));
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setLoadError(error.message || "Products could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, [
    activeCategory,
    effectiveMaxPrice,
    minPrice,
    availableMaxPrice,
    searchValue,
    selectedCategories,
    selectedColors,
    selectedGenders,
    selectedSizes,
    sortOrder,
  ]);

  const categories = useMemo(() => {
    const departments = [
      ...new Set(
        products
          .map((product) => product.department)
          .filter((department) => department && department !== "All departments"),
      ),
    ];
    const availableTags = new Set(products.flatMap((product) => product.tags));
    const labels = [
      "All",
      ...(products.some((product) => product.gender.includes("Men")) ? ["Men"] : []),
      ...(products.some((product) => product.gender.includes("Women")) ? ["Women"] : []),
      ...(products.some((product) =>
        product.gender.includes("Men") &&
        (
          product.category === "Shirts" ||
          /shirt|polo|t-shirt/i.test(product.name)
        )
      ) ? ["Men's T-Shirts"] : []),
      ...(products.some((product) =>
        product.gender.includes("Women") &&
        (
          product.category === "Shirts" ||
          /shirt/i.test(product.name)
        )
      ) ? ["Women's Shirts"] : []),
      ...departments,
      ...(products.some((product) => product.category === "Accessories") ? ["Accessories"] : []),
      ...(availableTags.has("casual") ? ["Casual"] : []),
      ...(availableTags.has("formal") ? ["Formal"] : []),
      ...(products.some((product) => product.isNewArrival) ? ["New Arrivals"] : []),
    ];
    return [...new Set(labels)].map((label) => ({
      label,
      icon: categoryIcons[label] || Grid2X2,
    }));
  }, [products]);

  const categoryFilters = useMemo(
    () => [...new Set(products.map((product) => product.category).filter(Boolean))].sort(),
    [products],
  );
  const colorOptions = useMemo(
    () =>
      [...new Set(products.flatMap((product) => product.colors))]
        .sort()
        .map((name) => ({ name, color: colorSwatches[name] || "#a66b24" })),
    [products],
  );
  const sizeOptions = useMemo(
    () => [...new Set(products.flatMap((product) => product.sizes))].sort(),
    [products],
  );
  useEffect(
    () => () => window.clearTimeout(notificationTimer.current),
    [],
  );

  const announce = (message) => {
    setNotification(message);
    window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(
      () => setNotification(""),
      3000,
    );
  };

  const toggleSelection = (setter, value) => {
    setter((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    );
  };

  const clearAll = () => {
    setSelectedGenders([]);
    setSelectedCategories([]);
    setSelectedSizes([]);
    setSelectedColors([]);
    setMinPrice(MIN_PRICE);
    setMaxPrice(null);
    setSearchValue("");
    setSortOrder("newest");
    setActiveCategory("All");
    setNotification("");
    if (initialSearch || initialCategory !== "All") {
      navigate("/products", { replace: true });
    }
  };

  const filteredProducts = useMemo(() => {
    const query = searchValue.trim().toLocaleLowerCase();
    const matchesActiveCategory = (product) => {
      if (activeCategory === "All") return true;
      if (activeCategory === "Men" || activeCategory === "Women") {
        return product.gender.includes(activeCategory);
      }
      if (activeCategory === "Men's T-Shirts") {
        return (
          product.gender.includes("Men") &&
          (
            product.category === "Shirts" ||
            /shirt|polo|t-shirt/i.test(product.name)
          )
        );
      }
      if (activeCategory === "Women's Shirts") {
        return (
          product.gender.includes("Women") &&
          (
            product.category === "Shirts" ||
            /shirt/i.test(product.name)
          )
        );
      }
      if (activeCategory === "Accessories") {
        return (
          product.category === "Accessories" ||
          product.department === "Accessories"
        );
      }
      if (activeCategory === "New Arrivals") return product.isNewArrival;
      if (activeCategory === "Casual" || activeCategory === "Formal") {
        return product.tags.includes(activeCategory.toLowerCase());
      }
      return (
        product.department === activeCategory ||
        product.category === activeCategory
      );
    };

    const matchesSearch = (product) => {
      if (!query) return true;
      const searchableText = [
        product.name,
        product.category,
        product.department,
        ...product.gender,
        ...product.colors,
        product.description,
      ]
        .join(" ")
        .toLocaleLowerCase();
      return searchableText.includes(query);
    };

    const matchedProducts = products.filter(
      (product) =>
        matchesActiveCategory(product) &&
        matchesSearch(product) &&
        product.price >= minPrice &&
        product.price <= effectiveMaxPrice &&
        (!selectedGenders.length ||
          selectedGenders.some((gender) => product.gender.includes(gender))) &&
        (!selectedCategories.length ||
          selectedCategories.includes(product.category)) &&
        (!selectedSizes.length ||
          selectedSizes.some((size) => product.sizes.includes(size))) &&
        (!selectedColors.length ||
          selectedColors.some((color) => product.colors.includes(color))),
    );

    return [...matchedProducts].sort((first, second) => {
      switch (sortOrder) {
        case "price-low":
          return first.price - second.price;
        case "price-high":
          return second.price - first.price;
        case "rating":
          return (second.rating ?? 0) - (first.rating ?? 0);
        case "popular":
          return (second.reviewCount ?? 0) - (first.reviewCount ?? 0);
        default:
          return (
            (Date.parse(second.createdAt) || 0) -
            (Date.parse(first.createdAt) || 0)
          );
      }
    });
  }, [
    activeCategory,
    effectiveMaxPrice,
    minPrice,
    products,
    searchValue,
    selectedCategories,
    selectedColors,
    selectedGenders,
    selectedSizes,
    sortOrder,
  ]);

  const handleAddToCart = (product) => {
    if (!product || !isProductAvailable(product)) {
      announce("This product is currently unavailable.");
      return;
    }

    const add = async () => {
      if (user) {
        await addCatalogItemToCart({
          product_id: product.catalogId,
          variant_id: null,
          color: "",
          size: "",
          quantity: 1,
        });
      } else if (!addToCart(product)) {
        throw new Error("This product could not be added to your cart.");
      }
      announce(`${product.name} added to your cart.`);
    };
    add().catch((error) => announce(error.message));
  };

  const handleToggleWishlist = (product) => {
    if (toggleWishlist(product.id)) {
      announce(
        wishlistIds.has(product.id)
          ? `${product.name} removed from your wishlist.`
          : `${product.name} added to your wishlist.`,
      );
    }
  };

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#342113]">
      <section
        aria-labelledby="shop-heading"
        className="relative isolate h-[180px] overflow-hidden bg-[#f7e4cf] sm:h-[205px] lg:h-[225px]"
      >
        <img
          src={heroBackground}
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          className="absolute inset-0 -z-20 h-full w-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff5e8]/90 via-[#fff1e0]/65 to-[#fff1e0]/5"
        />
        <div className="relative mx-auto flex h-full w-full max-w-[1920px] items-center px-5 sm:px-8 lg:px-14 xl:px-20">
          <div className="relative z-10 max-w-[620px] pr-10 sm:pr-0">
            <h1
              id="shop-heading"
              className="font-serif text-[28px] font-bold leading-tight tracking-[-0.5px] text-[#3d2818] sm:text-[36px] lg:text-[42px]"
            >
              Shop All Products
            </h1>
            <p className="mt-1.5 max-w-[520px] text-[12px] leading-relaxed text-[#4c3928] sm:text-[15px] lg:text-base">
              Discover the latest fashion collection for Men &amp; Women
            </p>
          </div>
          <img
            src={heroPicture}
            alt="Fashion models wearing the latest AI Fashion collection"
            fetchPriority="high"
            decoding="async"
            className="absolute bottom-0 right-0 z-0 h-[96%] w-[48%] object-contain object-bottom sm:right-[4%] sm:w-[43%] lg:right-[7%] lg:w-[40%] lg:max-w-[650px]"
          />
        </div>
      </section>

      <nav
        aria-label="Product categories"
        className="mx-auto w-full max-w-[1920px] overflow-x-auto px-4 py-4 sm:px-8 lg:px-12"
      >
        <div className="flex min-w-max gap-2.5 sm:gap-3">
          {categories.map(({ label, icon: Icon }) => {
            const isActive = activeCategory === label;
            return (
              <button
                key={label}
                type="button"
                aria-pressed={isActive}
                onClick={() => setActiveCategory(label)}
                className={`flex min-h-[76px] w-[78px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-xl border px-2 text-[10px] font-semibold transition-colors sm:min-h-[82px] sm:w-[92px] sm:text-[11px] ${
                  isActive
                    ? "border-[#d9ae70] bg-[#fff0d9] text-[#714517] shadow-[0_3px_10px_rgb(83_48_16/8%)]"
                    : "border-[#eee1d3] bg-[#fffdfa] text-[#533c27] hover:border-[#d9ae70] hover:bg-[#fff7ec]"
                }`}
              >
                <Icon aria-hidden="true" size={20} strokeWidth={1.8} />
                <span className="whitespace-nowrap">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <section className="mx-auto w-full max-w-[1920px] px-4 pb-8 sm:px-8 lg:px-12 lg:pb-12">
        <div className="mb-3 flex items-center justify-between lg:hidden">
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="shop-filters"
            onClick={() => setFiltersOpen((open) => !open)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#e7d8c8] bg-white px-3 text-sm font-semibold text-[#593719] hover:bg-[#fff3e4]"
          >
            <SlidersHorizontal aria-hidden="true" size={17} />
            {filtersOpen ? "Hide Filters" : "Filters"}
          </button>
          <span className="text-xs text-[#745f49]">
            {filteredProducts.length} items
          </span>
        </div>

        <div className="grid min-w-0 gap-4 lg:grid-cols-[270px_minmax(0,1fr)] lg:gap-5 xl:grid-cols-[292px_minmax(0,1fr)]">
          <aside
            id="shop-filters"
            aria-label="Product filters"
            className={`${
              filtersOpen ? "block" : "hidden"
            } h-fit rounded-2xl border border-[#eee1d3] bg-[#fffdfa] p-4 shadow-[0_3px_12px_rgb(83_48_16/5%)] lg:block lg:p-5`}
          >
            <div className="mb-1 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-[#3d2818]">
                <SlidersHorizontal aria-hidden="true" size={16} />
                Filters
              </h2>
              <button
                type="button"
                onClick={clearAll}
                className="rounded px-1 text-[11px] font-semibold text-[#a66b24] underline decoration-[#d9ae70] underline-offset-2 hover:bg-transparent hover:text-[#714517]"
              >
                Clear All
              </button>
            </div>

            <FilterSection title="Gender">
              <div className="grid grid-cols-2 gap-x-2 lg:grid-cols-1">
                <CheckOption
                  label="Men"
                  checked={selectedGenders.includes("Men")}
                  onChange={() => toggleSelection(setSelectedGenders, "Men")}
                />
                <CheckOption
                  label="Women"
                  checked={selectedGenders.includes("Women")}
                  onChange={() => toggleSelection(setSelectedGenders, "Women")}
                />
              </div>
            </FilterSection>

            <FilterSection title="Category">
              <div className="grid grid-cols-2 gap-x-2 lg:grid-cols-1">
                {categoryFilters
                  .slice(0, showMoreCategories ? categoryFilters.length : 5)
                  .map((label) => (
                    <CheckOption
                      key={label}
                      label={label}
                      checked={selectedCategories.includes(label)}
                      onChange={() =>
                        toggleSelection(setSelectedCategories, label)
                      }
                    />
                  ))}
              </div>
              {categoryFilters.length > 5 && (
                <button
                  type="button"
                  onClick={() => setShowMoreCategories((show) => !show)}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#714517] hover:bg-transparent hover:text-[#a66b24]"
                >
                  <Plus
                    aria-hidden="true"
                    size={13}
                    className={showMoreCategories ? "rotate-45 transition-transform" : ""}
                  />
                  {showMoreCategories ? "Less" : "More"}
                </button>
              )}
            </FilterSection>

            <FilterSection title="Size">
              <div className="flex flex-wrap gap-1.5">
                {sizeOptions.map((size) => (
                  <label
                    key={size}
                    className={`cursor-pointer rounded-md border px-2 py-1 text-[10px] font-semibold transition-colors ${
                      selectedSizes.includes(size)
                        ? "border-[#b9853e] bg-[#fff0d9] text-[#714517]"
                        : "border-[#e8d9c9] bg-white text-[#594738] hover:border-[#c89a5c]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedSizes.includes(size)}
                      onChange={() => toggleSelection(setSelectedSizes, size)}
                      className="sr-only"
                    />
                    {size}
                  </label>
                ))}
              </div>
            </FilterSection>

            <FilterSection title="Color">
              <div className="flex flex-wrap items-center gap-2">
                {colorOptions.slice(0, 7).map(({ name, color }) => {
                  const isSelected = selectedColors.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      title={name}
                      aria-label={`${name}${isSelected ? ", selected" : ""}`}
                      aria-pressed={isSelected}
                      onClick={() =>
                        toggleSelection(setSelectedColors, name)
                      }
                      style={{ backgroundColor: color }}
                      className={`grid h-5 w-5 place-items-center rounded-full ${
                        ["White", "Cream", "Beige"].includes(name)
                          ? "border border-[#d8caba]"
                          : ""
                      } ${
                        isSelected
                          ? "ring-2 ring-[#a66b24] ring-offset-2"
                          : "hover:ring-2 hover:ring-[#d9ae70] hover:ring-offset-1"
                      }`}
                    >
                      {isSelected && (
                        <Check
                          aria-hidden="true"
                          size={12}
                          className={
                            ["White", "Cream", "Beige"].includes(name)
                              ? "text-[#593719]"
                              : "text-white"
                          }
                        />
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  aria-label={showMoreColors ? "Fewer colors" : "More colors"}
                  aria-expanded={showMoreColors}
                  aria-controls="additional-shop-colors"
                  onClick={() => setShowMoreColors((show) => !show)}
                  className="grid h-5 w-5 place-items-center rounded-full border border-[#cdb99f] bg-white text-[#593719] hover:bg-[#fff1dc]"
                >
                  <Plus
                    aria-hidden="true"
                    size={13}
                    className={showMoreColors ? "rotate-45 transition-transform" : "transition-transform"}
                  />
                </button>
              </div>
              {showMoreColors && (
                <div
                  id="additional-shop-colors"
                  className="mt-2 flex flex-wrap gap-2"
                  aria-label="Additional available colors"
                >
                  {colorOptions.slice(7).map(({ name, color }) => {
                    const isSelected = selectedColors.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        title={name}
                        aria-label={`${name}${isSelected ? ", selected" : ""}`}
                        aria-pressed={isSelected}
                        onClick={() =>
                          toggleSelection(setSelectedColors, name)
                        }
                        style={{ backgroundColor: color }}
                        className={`grid h-5 w-5 place-items-center rounded-full ${
                          ["White", "Cream", "Beige"].includes(name)
                            ? "border border-[#d8caba]"
                            : ""
                        } ${
                          isSelected
                            ? "ring-2 ring-[#a66b24] ring-offset-2"
                            : "hover:ring-2 hover:ring-[#d9ae70] hover:ring-offset-1"
                        }`}
                      >
                        {isSelected && (
                          <Check
                            aria-hidden="true"
                            size={12}
                            className={
                              ["Cream", "Gray", "Grey", "White", "Beige"].includes(name)
                                ? "text-[#593719]"
                                : "text-white"
                            }
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </FilterSection>

            <FilterSection title="Price Range">
              <p className="flex items-center justify-between text-[10px] font-medium text-[#594738]">
                <span>PKR {minPrice.toLocaleString("en-PK")}</span>
                <span>PKR {effectiveMaxPrice.toLocaleString("en-PK")}</span>
              </p>
              <div
                className="relative mx-2 mt-3 h-6"
                aria-label="Price range"
              >
                <div className="absolute left-0 right-0 top-2.5 h-1 rounded-full bg-[#e6d9ca]" />
                <div
                  className="absolute top-2.5 h-1 rounded-full bg-[#bd8436]"
                  style={{
                    left: `${((minPrice - MIN_PRICE) / (availableMaxPrice - MIN_PRICE)) * 100}%`,
                    right: `${100 - ((effectiveMaxPrice - MIN_PRICE) / (availableMaxPrice - MIN_PRICE)) * 100}%`,
                  }}
                />
                <input
                  type="range"
                  min={MIN_PRICE}
                  max={Math.max(MIN_PRICE, effectiveMaxPrice - PRICE_STEP)}
                  step={PRICE_STEP}
                  value={minPrice}
                  aria-label="Minimum price"
                  onChange={(event) =>
                    setMinPrice(
                      Math.min(Number(event.target.value), effectiveMaxPrice - PRICE_STEP),
                    )
                  }
                  className="pointer-events-none absolute inset-0 h-6 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#a66b24] [&::-moz-range-thumb]:bg-white [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-[-5px] [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#a66b24] [&::-webkit-slider-thumb]:bg-white"
                />
                <input
                  type="range"
                  min={Math.min(availableMaxPrice, minPrice + PRICE_STEP)}
                  max={availableMaxPrice}
                  step={PRICE_STEP}
                  value={effectiveMaxPrice}
                  aria-label="Maximum price"
                  onChange={(event) =>
                    setMaxPrice(
                      Math.max(Number(event.target.value), minPrice + PRICE_STEP),
                    )
                  }
                  className="pointer-events-none absolute inset-0 h-6 w-full cursor-pointer appearance-none bg-transparent [&::-moz-range-track]:h-1 [&::-moz-range-track]:bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-[#a66b24] [&::-moz-range-thumb]:bg-white [&::-webkit-slider-runnable-track]:h-1 [&::-webkit-slider-runnable-track]:bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:mt-[-5px] [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-[#a66b24] [&::-webkit-slider-thumb]:bg-white"
                />
              </div>
            </FilterSection>
          </aside>

          <div className="min-w-0">
            <div className="mb-3 flex flex-wrap items-center gap-2.5 sm:gap-3">
              <label className="flex min-w-[180px] flex-1 items-center gap-2 rounded-full border border-[#e4d4c3] bg-[#fffdfa] px-3.5 py-2.5 focus-within:border-[#b9853e]">
                <Search aria-hidden="true" size={16} className="shrink-0 text-[#795a3a]" />
                <input
                  type="search"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="Search for products (e.g. shirt, jacket, kurta...)"
                  className="min-w-0 flex-1 bg-transparent text-[11px] text-[#342113] outline-none placeholder:text-[#927d69]"
                  aria-label="Search products"
                />
              </label>

              <div className="ml-auto flex items-center gap-2">
                <label htmlFor="shop-sort" className="hidden text-[11px] font-semibold text-[#594738] sm:block">
                  Sort By:
                </label>
                <div className="relative">
                  <select
                    id="shop-sort"
                    value={sortOrder}
                    onChange={(event) => setSortOrder(event.target.value)}
                    className="h-10 min-w-[132px] appearance-none rounded-full border border-[#e4d4c3] bg-[#fffdfa] py-2 pl-3 pr-9 text-[11px] font-semibold text-[#422d1d] outline-none focus:border-[#b9853e]"
                  >
                    <option value="newest">Newest First</option>
                    <option value="price-low">Price: Low to High</option>
                    <option value="price-high">Price: High to Low</option>
                    <option value="rating">Highest Rated</option>
                    <option value="popular">Most Popular</option>
                  </select>
                  <ChevronDown
                    aria-hidden="true"
                    size={14}
                    className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#684a2e]"
                  />
                </div>
              </div>

              <div className="hidden items-center rounded-lg border border-[#e4d4c3] bg-[#fffdfa] p-1 sm:flex">
                <button
                  type="button"
                  aria-label="Grid view"
                  aria-pressed={viewMode === "grid"}
                  onClick={() => setViewMode("grid")}
                  className={`grid h-8 w-8 place-items-center rounded-md transition ${
                    viewMode === "grid"
                      ? "bg-[#a66b24] text-white hover:bg-[#87531b]"
                      : "text-[#684a2e] hover:bg-[#f5e9dd]"
                  }`}
                >
                  <Grid2X2 aria-hidden="true" size={16} />
                </button>
                <button
                  type="button"
                  aria-label="List view"
                  aria-pressed={viewMode === "list"}
                  onClick={() => setViewMode("list")}
                  className={`grid h-8 w-8 place-items-center rounded-md transition ${
                    viewMode === "list"
                      ? "bg-[#a66b24] text-white hover:bg-[#87531b]"
                      : "text-[#684a2e] hover:bg-[#f5e9dd]"
                  }`}
                >
                  <AlignJustify aria-hidden="true" size={16} />
                </button>
              </div>
            </div>

            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-[11px] font-medium text-[#6e5842]">
                {filteredProducts.length
                  ? `Showing 1–${filteredProducts.length} of ${filteredProducts.length} Products`
                  : "Showing 0 Products"}
              </p>
              {activeCategory !== "All" && (
                <span className="rounded-full bg-[#fff0d9] px-2.5 py-1 text-[10px] font-semibold text-[#714517]">
                  {activeCategory}
                </span>
              )}
            </div>

            <div
              className={`grid min-w-0 gap-3 sm:gap-4 ${
                viewMode === "grid"
                  ? "grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4"
                  : "grid-cols-1"
              }`}
            >
              {isLoading ? (
                <p role="status" className="col-span-full py-12 text-center text-sm text-[#604a36]">
                  Loading products...
                </p>
              ) : loadError ? (
                <p role="alert" className="col-span-full rounded-xl border border-[#dfb1a5] bg-[#fff0ec] px-4 py-3 text-sm text-[#9a3f35]">
                  Products could not be loaded: {loadError}
                </p>
              ) : filteredProducts.map((product) => (
                <ShopProductCard
                  key={product.id}
                  product={product}
                  viewMode={viewMode}
                  isWishlisted={wishlistIds.has(product.id)}
                  onToggleWishlist={() => handleToggleWishlist(product)}
                  onAddToCart={() => handleAddToCart(product)}
                />
              ))}
            </div>

            {!isLoading && !loadError && filteredProducts.length === 0 && (
              <div className="mt-5 rounded-2xl border border-[#eee1d3] bg-[#fffdfa] px-5 py-10 text-center">
                <h2 className="font-serif text-lg font-bold text-[#3d2818]">
                  No products found
                </h2>
                <p className="mt-2 text-sm text-[#745f49]">
                  Try changing your search or filters to see more styles.
                </p>
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-4 rounded-full bg-[#a66b24] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#87531b]"
                >
                  Clear Filters
                </button>
              </div>
            )}
          </div>
        </div>
        {notification && (
          <div
            role="status"
            className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-xl border border-[#e7d8c8] bg-[#fffdfa] px-4 py-3 text-sm font-medium text-[#593719] shadow-lg"
          >
            {notification}
          </div>
        )}
      </section>
    </main>
  );
}

export default ShopAllProducts;
