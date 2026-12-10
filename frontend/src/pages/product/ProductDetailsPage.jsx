import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  Ruler,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
  ZoomIn,
} from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../../lib/apiClient.js";
import {
  fetchAllCatalogProducts,
  mapCatalogProduct,
} from "../../data/catalogProducts.js";
import { useShopState } from "../../context/useShopState.js";
import { useAuth } from "../../context/useAuth.js";
import ProductReviewsSection from "../../components/product/ProductReviewsSection.jsx";
import {
  formatCurrency,
  formatFixedNumber,
  parseOptionalNumber,
} from "../../lib/numberFormat.js";
import {
  getProductImage,
  getProductImages,
  getProductSlug,
  isProductAvailable,
} from "../../data/shopProducts.js";

const colorValues = {
  Beige: "#e8cda8",
  Black: "#211c19",
  Brown: "#80512f",
  Burgundy: "#762d41",
  Cream: "#f3e5ce",
  Gold: "#c79a39",
  Grey: "#8b8985",
  Navy: "#273c5b",
  Olive: "#68734b",
  Red: "#a6332b",
  Tan: "#bf8a54",
  White: "#fff",
};

const assistantLinks = [
  {
    title: "AI Outfit Suggestions",
    description: "Get outfit ideas that match your style.",
    href: "/ai-stylist",
    icon: Shirt,
  },
  {
    title: "Virtual Try-On",
    description: "Preview how a look could suit you.",
    href: "/virtual-try-on",
    icon: Sparkles,
  },
  {
    title: "AI Size Recommendation",
    description: "Explore personalized size guidance.",
    href: "/size-recommendations",
    icon: Ruler,
  },
];
const EMPTY_REVIEW_SUMMARY = {
  average_rating: 0,
  approved_review_count: 0,
  rating_distribution: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 },
};

async function fetchAllReviewPages(path, signal) {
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

function ProductGallery({ product }) {
  const images = getProductImages(product);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);
  const selectedImage = images[selectedIndex] ?? images[0];

  useEffect(() => {
    if (!zoomed) return undefined;

    const closeOnEscape = (event) => {
      if (event.key === "Escape") setZoomed(false);
    };

    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [zoomed]);

  if (!images.length) {
    return (
      <div className="grid min-h-[360px] place-items-center rounded-[20px] border border-[#ead9ca] bg-[#f4dfca] px-5 text-center text-sm text-[#604a36]">
        Product images are not available.
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <div
          className="grid shrink-0 grid-cols-4 gap-2 sm:w-[66px] sm:grid-cols-1 sm:content-start"
          aria-label="Product images"
        >
          {images.map((image, index) => (
            <button
              type="button"
              key={image.src}
              onClick={() => setSelectedIndex(index)}
              aria-label={`Show image ${index + 1}: ${image.alt}`}
              aria-pressed={selectedIndex === index}
              className={`aspect-[0.9] overflow-hidden rounded-xl border bg-[#f7e6d5] transition sm:w-full ${
                selectedIndex === index
                  ? "border-[#a66b24] ring-2 ring-[#a66b24]/25"
                  : "border-[#ead9ca] hover:border-[#c89143]"
              }`}
            >
              <img
                src={image.src}
                alt=""
                className="h-full w-full object-cover"
                loading={index === 0 ? "eager" : "lazy"}
              />
            </button>
          ))}
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden rounded-[20px] border border-[#ead9ca] bg-[#f4dfca]">
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`View ${product.name} image full screen`}
            className="group block aspect-[0.9] w-full cursor-zoom-in focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#a66b24]"
          >
            <img
              src={selectedImage.src}
              alt={selectedImage.alt}
              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.02]"
              fetchPriority="high"
            />
          </button>
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`Enlarge ${product.name} image`}
            className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-xl border border-[#ead9ca] bg-[#fffaf6]/90 text-[#3d2818] shadow-sm transition hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a66b24]"
          >
            <ZoomIn size={19} aria-hidden="true" />
          </button>
          <p className="absolute bottom-3 left-3 rounded-full bg-[#fffaf6]/85 px-3 py-1 text-[11px] font-medium text-[#593719]">
            {selectedIndex + 1} / {images.length}
          </p>
        </div>
      </div>

      {zoomed && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#21170f]/90 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label={`${product.name} image preview`}
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Close image preview"
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-[#fffaf6] text-[#3d2818] transition hover:bg-[#f1dfca]"
          >
            <X size={22} aria-hidden="true" />
          </button>
          <img
            src={selectedImage.src}
            alt={selectedImage.alt}
            className="max-h-[90vh] max-w-full rounded-xl object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}

function AssistantSidebar() {
  return (
    <aside className="rounded-[20px] border border-[#ecd9c5] bg-gradient-to-b from-[#fffaf4] to-[#f8ead9] p-4 shadow-[0_8px_24px_rgba(83,49,22,0.07)] sm:p-5">
      <div className="flex items-center gap-2">
        <h2 className="font-display text-[22px] font-bold italic leading-tight text-[#3d2818]">
          AI Fashion Assistant
        </h2>
        <Sparkles
          size={19}
          className="shrink-0 text-[#b87918]"
          aria-hidden="true"
        />
      </div>
      <p className="mt-1 text-[13px] leading-relaxed text-[#493727]">
        Try our smart AI features for a personalized shopping experience.
      </p>

      <Link
        to="/ai-stylist"
        className="mt-4 flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#b87506] to-[#8f5700] px-4 text-sm font-bold text-white shadow-sm transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24]"
      >
        <Sparkles size={18} aria-hidden="true" />
        AI Recommendations
        <ChevronRight size={17} aria-hidden="true" />
      </Link>

      <div className="mt-3 grid gap-2">
        {assistantLinks.map(({ title, description, href, icon: Icon }) => (
          <Link
            key={title}
            to={href}
            className="group flex min-h-[72px] items-center gap-3 rounded-2xl border border-[#eddbc7] bg-[#fffaf5] p-3 shadow-[0_3px_8px_rgba(83,49,22,0.05)] transition hover:-translate-y-0.5 hover:border-[#d3ad7c] hover:shadow-[0_8px_16px_rgba(83,49,22,0.1)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#a66b24]"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f5e1c5] text-[#8d5813]">
              <Icon size={23} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-bold leading-tight text-[#21170f]">
                {title}
              </span>
              <span className="mt-1 block text-[11px] leading-snug text-[#4c3a2a]">
                {description}
              </span>
            </span>
            <ChevronRight
              size={17}
              className="shrink-0 text-[#593719] transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
      <p className="mt-3 text-center text-[10px] text-[#765b42]">
        AI features are preview links in this frontend.
      </p>
    </aside>
  );
}

function ProductRating({ product, compact = false, error = "" }) {
  const rating = parseOptionalNumber(product.rating);
  const reviewCount = parseOptionalNumber(product.reviewCount);
  if (error) {
    return (
      <span role="alert" className="text-[12px] text-[#a24737]">
        Customer ratings could not be loaded.
      </span>
    );
  }
  if (reviewCount === null || reviewCount === 0 || rating === null) {
    return (
      <span className="text-[12px] text-[#604a36]">
        No approved customer ratings yet.
      </span>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${compact ? "" : "mt-2"}`}>
      <span className="inline-flex items-center gap-0.5 text-[#c88915]">
        {Array.from({ length: 5 }, (_, index) => (
          <Star
            key={index}
            size={compact ? 14 : 18}
            fill="currentColor"
            strokeWidth={1.5}
            aria-hidden="true"
          />
        ))}
      </span>
      <span className="text-[12px] font-semibold text-[#302319]">
        {formatFixedNumber(rating, 1)}
      </span>
      <span className="text-[12px] text-[#604a36]">
        ({reviewCount} Reviews)
      </span>
    </div>
  );
}

function ProductTabs({
  product,
  activeTab,
  onChange,
  reviewSummary,
  reviews,
  myReview,
  reviewLoading,
  reviewError,
  user,
  onReviewSubmitted,
}) {
  const hasReviews = (parseOptionalNumber(product.reviewCount) ?? 0) > 0;
  const tabs = [
    { id: "description", label: "Description" },
    { id: "specifications", label: "Specifications" },
    {
      id: "reviews",
      label: hasReviews ? `Reviews (${product.reviewCount})` : "Reviews",
    },
  ];
  const specifications = [
    ...Object.entries(product.specifications),
    ["Category", product.category],
    ["Department", product.department],
    ["Available colors", product.colors.join(", ") || "Not specified"],
    ["Available sizes", product.sizes.join(", ") || "One size"],
    [
      "Availability",
      isProductAvailable(product) ? "In stock" : "Out of stock",
    ],
  ];
  const features = product.features ?? [
    `${product.category} from the AI Fashion collection`,
    `${product.colors.length} color option${product.colors.length === 1 ? "" : "s"}`,
    isProductAvailable(product) ? "Available to order" : "Currently unavailable",
  ];

  return (
    <section aria-label="Product information" className="min-w-0">
      <div
        className="flex gap-2 overflow-x-auto border-b border-[#ead9ca]"
        role="tablist"
        aria-label="Product information tabs"
      >
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            id={`product-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            aria-controls="product-tab-panel"
            onClick={() => onChange(id)}
            className={`min-h-10 shrink-0 rounded-t-xl px-4 text-[13px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#a66b24] ${
              activeTab === id
                ? "bg-[#f6d99f] text-[#2d1c11]"
                : "bg-[#fffaf6] text-[#493727] hover:bg-[#f8eddf]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        id="product-tab-panel"
        role="tabpanel"
        aria-labelledby={`product-tab-${activeTab}`}
        className="min-h-[205px] rounded-b-2xl border border-t-0 border-[#ead9ca] bg-[#fffaf6] p-4 sm:p-5"
      >
        {activeTab === "description" && (
          <div className="grid gap-5 sm:grid-cols-[minmax(0,1.15fr)_minmax(180px,0.85fr)]">
            <div>
              <h2 className="font-display text-lg font-bold text-[#2d1c11]">
                Product Description
              </h2>
              <p className="mt-2 text-[13px] leading-relaxed text-[#493727]">
                {product.description}
              </p>
              <ul className="mt-4 grid gap-2">
                {features.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-[12px] text-[#302319]"
                  >
                    <Check
                      size={15}
                      className="mt-0.5 shrink-0 text-[#a66b24]"
                      aria-hidden="true"
                    />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl bg-[#fbf0e2] p-4">
              <h3 className="text-[12px] font-bold text-[#302319]">
                Customer rating summary
              </h3>
              {reviewError ? (
                <p role="alert" className="mt-2 text-[12px] text-[#a24737]">
                  Rating data could not be loaded: {reviewError}
                </p>
              ) : hasReviews ? (
                <>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-3xl font-bold text-[#302319]">
                      {formatFixedNumber(product.rating, 1)}
                    </span>
                    <div>
                      <ProductRating product={product} compact />
                      <p className="mt-1 text-[11px] text-[#604a36]">
                        From {product.reviewCount} approved customer reviews
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-relaxed text-[#604a36]">
                    Individual reviews are listed in the Reviews tab.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-[12px] leading-relaxed text-[#604a36]">
                  This product does not have customer ratings yet.
                </p>
              )}
            </div>
          </div>
        )}

        {activeTab === "specifications" && (
          <div>
            <h2 className="font-display text-lg font-bold text-[#2d1c11]">
              Product Specifications
            </h2>
            <dl className="mt-3 divide-y divide-[#ecdfd1]">
              {specifications.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-[minmax(110px,0.7fr)_minmax(0,1.3fr)] gap-3 py-2 text-[12px]"
                >
                  <dt className="font-semibold text-[#493727]">{label}</dt>
                  <dd className="text-[#302319]">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {activeTab === "reviews" &&
          (product.type === "catalog" ? (
            <ProductReviewsSection
              productId={product.catalogId}
              reviews={reviews}
              summary={reviewSummary}
              mine={myReview}
              isLoading={reviewLoading}
              error={reviewError}
              user={user}
              onReviewSubmitted={onReviewSubmitted}
            />
          ) : (
            <p className="text-[12px] leading-relaxed text-[#604a36]">
              Reviews can be submitted for products managed by the catalog API.
            </p>
          ))}
      </div>
    </section>
  );
}

function RelatedProducts({ product, wishlistIds, onToggleWishlist }) {
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    fetchAllCatalogProducts("/products/", controller.signal)
      .then((products) => {
        if (!controller.signal.aborted) {
          setCatalogProducts(products.map(mapCatalogProduct));
          setLoadError("");
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setLoadError(error.message || "Related products could not be loaded.");
        }
      });
    return () => controller.abort();
  }, []);

  const relatedProducts = useMemo(() => {
    const productsById = new Map();
    catalogProducts.forEach((item) => {
      productsById.set(item.id, item);
      productsById.set(item.slug, item);
    });
    const related = (product.relatedProducts || [])
      .map((id) => productsById.get(id))
      .filter((item) => item && item.id !== product.id);
    const candidates = [
      ...related,
      ...catalogProducts.filter((item) => item.id !== product.id),
    ];
    return [...new Map(candidates.map((item) => [item.id, item])).values()].slice(
      0,
      4,
    );
  }, [catalogProducts, product]);

  return (
    <section
      aria-labelledby="related-products-heading"
      className="min-w-0 rounded-[20px] border border-[#efe1d2] bg-[#fffaf6] p-4 shadow-[0_4px_16px_rgba(83,49,22,0.04)] sm:p-5"
    >
      <h2
        id="related-products-heading"
        className="font-display text-[22px] font-bold leading-tight text-[#2d1c11]"
      >
        You May Also Like
      </h2>
      {loadError && (
        <p role="alert" className="mt-3 text-xs text-[#9a3f35]">
          {loadError}
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2 2xl:grid-cols-4">
        {relatedProducts.map((item) => {
          const isWishlisted = wishlistIds.has(item.id);

          return (
            <article
              key={item.id}
              className="group relative min-w-0 overflow-hidden rounded-xl border border-[#efe1d2] bg-[#fff7ef] transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Link
                to={`/product/${getProductSlug(item)}`}
                aria-label={`View ${item.name}`}
                className="block"
              >
                <div className="aspect-square overflow-hidden bg-[#f5e4d3]">
                  <img
                    src={getProductImage(item)}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-2.5">
                  <h3 className="truncate text-[12px] font-semibold text-[#302319]">
                    {item.name}
                  </h3>
                  <p className="mt-1 text-[12px] font-bold text-[#302319]">
                    PKR {formatCurrency(item.price)}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                aria-label={`${isWishlisted ? "Remove" : "Add"} ${item.name} ${
                  isWishlisted ? "from" : "to"
                } wishlist`}
                aria-pressed={isWishlisted}
                onClick={() => onToggleWishlist(item)}
                className={`absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/95 shadow-sm transition hover:bg-[#f7e5cd] ${
                  isWishlisted ? "text-[#a66b24]" : "text-[#3d2818]"
                }`}
              >
                <Heart
                  size={17}
                  fill={isWishlisted ? "currentColor" : "none"}
                  aria-hidden="true"
                />
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

function ProductNotFound() {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#fffaf6] px-5 py-16 text-center text-[#302319]">
      <div>
        <p className="font-display text-3xl font-bold text-[#704316]">
          Product not found
        </p>
        <p className="mt-2 text-sm text-[#604a36]">
          This product may have moved or is not available in this preview.
        </p>
        <Link
          to="/products"
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#704316] px-5 text-sm font-semibold text-white transition hover:bg-[#8a5827]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Browse products
        </Link>
      </div>
    </main>
  );
}

function ProductDetailsContent({ product }) {
  const {
    addCatalogItemToCart,
    addToCart,
    isCatalogCart,
    toggleWishlist,
    wishlistIds,
  } = useShopState();
  const [selectedColor, setSelectedColor] = useState(
    product?.colors[0] ?? "",
  );
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState("description");
  const [status, setStatus] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const { user } = useAuth();
  const productType = product?.type;
  const productId = product?.catalogId;
  const productSlug = product?.slug;
  const userId = user?.id;
  const [reviewData, setReviewData] = useState({
    productId: null,
    summary: EMPTY_REVIEW_SUMMARY,
    reviews: [],
    mine: null,
    error: "",
  });

  const fetchReviewData = useCallback(
    async (signal) => {
      if (productType !== "catalog") return null;
      const query = `?product=${encodeURIComponent(productId)}`;
      const requests = [
        apiRequest(
          `/products/${encodeURIComponent(productSlug)}/rating-summary/`,
          { signal },
        ),
        fetchAllReviewPages(`/reviews/${query}`, signal),
        userId
          ? fetchAllReviewPages(`/reviews/${query}&mine=true`, signal)
          : Promise.resolve(null),
      ];
      const [summary, reviewPage, minePage] = await Promise.all(requests);
      return {
        productId,
        summary,
        reviews: reviewPage,
        mine: minePage?.[0] || null,
        error: "",
      };
    },
    [productId, productSlug, productType, userId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const data = await fetchReviewData(controller.signal);
        if (data && !controller.signal.aborted) setReviewData(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          setReviewData({
            productId,
            summary: EMPTY_REVIEW_SUMMARY,
            reviews: [],
            mine: null,
            error: error.message,
          });
        }
      }
    };
    load();
    return () => controller.abort();
  }, [fetchReviewData, productId]);

  const refreshReviewData = useCallback(async () => {
    try {
      const data = await fetchReviewData();
      if (data) setReviewData(data);
    } catch (error) {
      setReviewData({
        productId,
        summary: EMPTY_REVIEW_SUMMARY,
        reviews: [],
        mine: null,
        error: error.message,
      });
    }
  }, [fetchReviewData, productId]);

  const activeReviewData =
    reviewData.productId === productId
      ? reviewData
      : {
          productId,
          summary: EMPTY_REVIEW_SUMMARY,
          reviews: [],
          mine: null,
          error: "",
        };
  const reviewSummary = activeReviewData.summary;
  const reviews = activeReviewData.reviews;
  const myReview = activeReviewData.mine;
  const reviewError = activeReviewData.error;
  const reviewLoading =
    productType === "catalog" && reviewData.productId !== productId;

  const ratedProduct =
    productType === "catalog"
      ? {
          ...product,
          rating: parseOptionalNumber(reviewSummary?.average_rating),
          reviewCount: parseOptionalNumber(
            reviewSummary?.approved_review_count,
          ),
        }
      : { ...product, rating: null, reviewCount: null };

  const isWishlisted = wishlistIds.has(product.id);
  const needsColor = product.colors.length > 0 && !selectedColor;
  const needsSize = product.sizes.length > 0 && !selectedSize;
  const discount = parseOptionalNumber(product.discount) ?? 0;
  const price = parseOptionalNumber(product.price);
  const priceAvailable = price !== null && price >= 0;
  const isAvailable = priceAvailable && isProductAvailable(product);
  const selectedVariant = (product.variants || []).find(
    (variant) =>
      variant.is_active &&
      (!variant.color ||
        variant.color.toLowerCase() === selectedColor.toLowerCase()) &&
      (!variant.size ||
        variant.size.toLowerCase() === selectedSize.toLowerCase()),
  );
  const displayedPrice =
    price === null
      ? null
      : price + (parseOptionalNumber(selectedVariant?.additional_price) ?? 0);

  const handleAddToCart = async () => {
    if (needsColor) {
      setStatus("Choose a color before adding this item to your cart.");
      return;
    }
    if (needsSize) {
      setStatus("Choose a size before adding this item to your cart.");
      return;
    }

    setIsAdding(true);
    try {
      if (product.type === "catalog" && isCatalogCart) {
        const variants = (product.variants || []).filter(
          (variant) => variant.is_active,
        );
        if (variants.length && !selectedVariant) {
          setStatus("The selected color and size combination is unavailable.");
          return;
        }
        await addCatalogItemToCart({
          product_id: product.catalogId,
          variant_id: selectedVariant?.id ?? null,
          color: selectedColor,
          size: selectedSize,
          quantity,
        });
        setStatus(`${quantity} ${product.name} added to your cart.`);
      } else {
        const added = addToCart(product, {
          quantity,
          color: selectedColor || null,
          size: selectedSize || null,
        });
        setStatus(
          added
            ? `${quantity} ${product.name} added to your cart.`
            : "This product could not be added to your cart.",
        );
      }
    } catch (error) {
      setStatus(error.message);
    } finally {
      setIsAdding(false);
    }
  };

  const handleToggleWishlist = (item) => {
    if (!toggleWishlist(item.id)) {
      setStatus(`${item.name} could not be added to your wishlist.`);
      return;
    }
    setStatus(
      wishlistIds.has(item.id)
        ? `${item.name} removed from your wishlist.`
        : `${item.name} added to your wishlist.`,
    );
  };

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#21170f]">
      <div className="mx-auto w-full max-w-[1440px] px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex min-w-0 flex-wrap items-center gap-1.5 text-[11px] text-[#79572f] sm:text-xs"
        >
          <Link to="/" className="hover:text-[#a66b24]">
            Home
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <Link to="/products" className="hover:text-[#a66b24]">
            Shop
          </Link>
          <ChevronRight size={13} aria-hidden="true" />
          <span>{product.gender.join(", ") || product.department}</span>
          <ChevronRight size={13} aria-hidden="true" />
          <span>{product.category}</span>
          <ChevronRight size={13} aria-hidden="true" />
          <span className="truncate font-semibold text-[#302319]">
            {product.name}
          </span>
        </nav>

        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.08fr)_minmax(280px,0.95fr)_250px]">
          <ProductGallery key={product.id} product={product} />

          <section aria-labelledby="product-name" className="min-w-0">
            <h1
              id="product-name"
              className="font-display text-[clamp(28px,3vw,38px)] font-bold leading-tight tracking-[-0.7px] text-[#21130d]"
            >
              {product.name}
            </h1>
            <ProductRating product={ratedProduct} error={reviewError} />

            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="text-[26px] font-extrabold leading-tight text-[#8c5a16] sm:text-[29px]">
                {priceAvailable
                  ? `PKR ${formatCurrency(displayedPrice)}`
                  : "Price unavailable"}
              </span>
              {discount > 0 && priceAvailable && (
                <>
                  <span className="text-[14px] font-medium text-[#907c68] line-through">
                    PKR {formatCurrency(product.originalPrice)}
                  </span>
                  <span className="rounded-full bg-gradient-to-r from-[#b87506] to-[#8f5700] px-3 py-1 text-[11px] font-bold text-white">
                    Save {discount}%
                  </span>
                </>
              )}
            </div>

            <p className="mt-2 text-[13px] leading-relaxed text-[#392b20]">
              {product.description}
            </p>

            <div className="mt-4">
              <p className="text-[13px] font-semibold text-[#302319]">
                Color: <span className="font-normal">{selectedColor}</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                {product.colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Choose ${color} color`}
                    aria-pressed={selectedColor === color}
                    title={color}
                    onClick={() => setSelectedColor(color)}
                    className={`grid h-9 w-9 place-items-center rounded-full border border-[#d8c7b4] transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] ${
                      selectedColor === color
                        ? "ring-2 ring-[#a66b24] ring-offset-2 ring-offset-[#fffaf6]"
                        : "hover:scale-105"
                    }`}
                    style={{ backgroundColor: colorValues[color] ?? "#ddd" }}
                  >
                    {selectedColor === color && (
                      <Check
                        size={18}
                        className={
                          color === "Black" || color === "Navy"
                            ? "text-white"
                            : "text-[#fffaf6]"
                        }
                        aria-hidden="true"
                      />
                    )}
                  </button>
                ))}
              </div>
            </div>

            {product.sizes.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[13px] font-semibold text-[#302319]">
                    Size:{" "}
                    <span className="font-normal">
                      {selectedSize || "Select a size"}
                    </span>
                  </p>
                  <Link
                    to="/size-recommendations"
                    className="text-[12px] font-semibold text-[#9a6018] underline underline-offset-2 hover:text-[#5f3b12]"
                  >
                    Size Guide
                  </Link>
                </div>
                <div className="mt-2 grid grid-cols-5 gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      type="button"
                      aria-pressed={selectedSize === size}
                      onClick={() => setSelectedSize(size)}
                      className={`min-h-10 rounded-xl border text-[12px] font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#a66b24] ${
                        selectedSize === size
                          ? "border-[#a66b24] bg-[#fff1dc] text-[#533212] shadow-sm"
                          : "border-[#ead9ca] bg-[#fffaf6] text-[#302319] hover:border-[#c89143]"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4">
              <p className="mb-2 text-[13px] font-semibold text-[#302319]">
                Quantity
              </p>
              <div
                className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-[#ead9ca] bg-[#fffaf6]"
                aria-label="Quantity selector"
              >
                <button
                  type="button"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  aria-label="Decrease quantity"
                  disabled={quantity <= 1}
                  className="grid h-full w-10 place-items-center text-[#302319] transition hover:bg-[#f8eddf] disabled:cursor-not-allowed disabled:text-[#b7a99a]"
                >
                  <span aria-hidden="true">−</span>
                </button>
                <span
                  aria-live="polite"
                  className="grid h-full min-w-14 place-items-center border-x border-[#ead9ca] px-3 text-[13px]"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((current) => current + 1)}
                  aria-label="Increase quantity"
                  className="grid h-full w-10 place-items-center text-[#302319] transition hover:bg-[#f8eddf]"
                >
                  <span aria-hidden="true">+</span>
                </button>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-[1.15fr_1fr]">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!isAvailable || needsColor || needsSize || isAdding}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#b87506] to-[#8f5700] px-4 text-[13px] font-bold text-white shadow-sm transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] disabled:cursor-not-allowed disabled:from-[#a99c8c] disabled:to-[#8e8171]"
              >
                <ShoppingBag size={18} aria-hidden="true" />
                {isAdding
                  ? "Adding..."
                  : isAvailable
                    ? "Add to Cart"
                    : priceAvailable
                      ? "Out of Stock"
                      : "Price unavailable"}
              </button>
              <button
                type="button"
                onClick={() => handleToggleWishlist(product)}
                aria-pressed={isWishlisted}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#bca58b] bg-[#fffaf6] px-4 text-[13px] font-semibold text-[#302319] transition hover:bg-[#f8eddf] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24]"
              >
                <Heart
                  size={18}
                  fill={isWishlisted ? "currentColor" : "none"}
                  className={isWishlisted ? "text-[#a66b24]" : ""}
                  aria-hidden="true"
                />
                {isWishlisted ? "Wishlisted" : "Add to Wishlist"}
              </button>
            </div>
            {status && (
              <p
                role="status"
                className="mt-2 text-[12px] font-medium text-[#704316]"
              >
                {status}
              </p>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#ead9ca] pt-3 text-[11px] text-[#604a36]">
              <p className="flex items-center gap-2">
                <Truck size={15} className="text-[#8b5a24]" aria-hidden="true" />
                Shipping details at checkout
              </p>
              <p className="flex items-center gap-2">
                <ShieldCheck
                  size={15}
                  className="text-[#8b5a24]"
                  aria-hidden="true"
                />
                Secure shopping experience
              </p>
              <p className="flex items-center gap-2">
                <BadgeCheck
                  size={15}
                  className="text-[#8b5a24]"
                  aria-hidden="true"
                />
                {isAvailable ? "Available now" : "Currently unavailable"}
              </p>
              <p className="flex items-center gap-2">
                <Ruler size={15} className="text-[#8b5a24]" aria-hidden="true" />
                {product.sizes.length > 0 ? "Multiple sizes" : "One size"}
              </p>
            </div>
          </section>

          <div>
            <AssistantSidebar />
          </div>
        </div>

        <div
          className={`mt-6 grid items-start gap-5 ${
            product.type === "catalog"
              ? ""
              : "lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
          }`}
        >
          <ProductTabs
            product={ratedProduct}
            activeTab={activeTab}
            onChange={setActiveTab}
            reviewSummary={reviewSummary}
            reviews={reviews}
            myReview={myReview}
            reviewLoading={reviewLoading}
            reviewError={reviewError}
            user={user}
            onReviewSubmitted={refreshReviewData}
          />
          <RelatedProducts
            product={product}
            wishlistIds={wishlistIds}
            onToggleWishlist={handleToggleWishlist}
          />
        </div>
        <Link
          to="/products"
          className="mt-5 inline-flex items-center gap-2 text-[12px] font-semibold text-[#704316] transition hover:text-[#a66b24]"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          Continue shopping
        </Link>
      </div>
    </main>
  );
}

function ProductLoadError({ error }) {
  return (
    <main className="flex flex-1 items-center justify-center bg-[#fffaf6] px-5 py-16 text-center text-[#302319]">
      <div>
        <p className="font-display text-2xl font-bold text-[#704316]">
          Product could not be loaded
        </p>
        <p role="alert" className="mt-2 text-sm text-[#604a36]">
          {error}
        </p>
        <Link
          to="/products"
          className="mt-5 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#704316] px-5 text-sm font-semibold text-white transition hover:bg-[#8a5827]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Browse products
        </Link>
      </div>
    </main>
  );
}

function ProductDetailsPage() {
  const { slug } = useParams();
  const [catalogProduct, setCatalogProduct] = useState({
    slug: "",
    product: null,
    error: "",
  });

  useEffect(() => {
    const controller = new AbortController();
    apiRequest(`/products/${encodeURIComponent(slug)}/`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!controller.signal.aborted) {
          setCatalogProduct({
            slug,
            product: mapCatalogProduct(response),
            error: "",
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setCatalogProduct({ slug, product: null, error: error.message });
        }
      });
    return () => controller.abort();
  }, [slug]);

  const hasCatalogResult = catalogProduct.slug === slug;
  const product = hasCatalogResult ? catalogProduct.product : null;

  if (!product && !hasCatalogResult) {
    return (
      <main className="flex flex-1 items-center justify-center bg-[#fffaf6] px-5 py-16 text-sm text-[#604a36]">
        Loading product...
      </main>
    );
  }
  if (!product) {
    return catalogProduct.error ? (
      <ProductLoadError error={catalogProduct.error} />
    ) : (
      <ProductNotFound />
    );
  }
  return <ProductDetailsContent key={product.id} product={product} />;
}

export default ProductDetailsPage;
