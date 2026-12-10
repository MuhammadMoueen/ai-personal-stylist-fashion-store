import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Plane,
  RefreshCw,
  Shirt,
  Sparkles,
  PartyPopper,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import OutfitCard from "../../components/ai-recommendations/OutfitCard.jsx";
import RecommendationHero from "../../components/ai-recommendations/RecommendationHero.jsx";
import RecommendationPreferences from "../../components/ai-recommendations/RecommendationPreferences.jsx";
import VirtualTryOnBanner from "../../components/ai-recommendations/VirtualTryOnBanner.jsx";
import { useAuth } from "../../context/useAuth.js";
import { useShopState } from "../../context/useShopState.js";
import { mapCatalogProduct } from "../../data/catalogProducts.js";
import { apiRequest } from "../../lib/apiClient.js";

const categoryTabs = [
  { name: "All Looks", icon: Sparkles },
  { name: "Casual", icon: Shirt },
  { name: "Formal", icon: BriefcaseBusiness },
  { name: "Streetwear", icon: Shirt },
  { name: "Party", icon: PartyPopper },
  { name: "Office", icon: BriefcaseBusiness },
  { name: "Travel", icon: Plane },
];

const initialPreferences = {
  occasion: "Casual",
  style: "Modern",
  season: "Winter",
  color: "Brown",
};

function mapRecommendation(item) {
  const product = mapCatalogProduct({
    id: item.product_id,
    legacy_id: item.legacy_id,
    slug: item.slug,
    name: item.name,
    description: item.description,
    sku: "",
    regular_price: item.regular_price,
    sale_price: item.sale_price,
    effective_price: item.effective_price,
    category: item.category ? { name: item.category } : null,
    colors: item.colors || [],
    sizes: item.sizes || [],
    stock_quantity: item.stock_quantity,
    stock_is_tracked: item.stock_is_tracked,
    storefront_data: { tags: item.tags || [] },
    images: item.image
      ? [{ image: item.image, alt_text: item.name }]
      : [],
    variants: [],
  });
  const image = product.images[0]?.src || "";

  return {
    ...product,
    mainImage: image,
    items: image ? [{ src: image, alt: item.name }] : [],
    description: item.explanation || product.description,
  };
}

function AIRecommendationsPage() {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [appliedPreferences, setAppliedPreferences] = useState(initialPreferences);
  const [recommendations, setRecommendations] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All Looks");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [preferenceMessage, setPreferenceMessage] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [savedStyles, setSavedStyles] = useState([]);
  const [savedStylesLoading, setSavedStylesLoading] = useState(true);
  const [savedStylesError, setSavedStylesError] = useState("");
  const { addCatalogItemToCart, addToCart, toggleWishlist, wishlistIds } =
    useShopState();
  const { user } = useAuth();
  const navigate = useNavigate();

  const requestRecommendations = useCallback(async (selected, signal) => {
    try {
      const response = await apiRequest("/ai/recommendations/", {
        method: "POST",
        body: selected,
        signal,
      });
      if (signal?.aborted) return;
      setRecommendations((response.recommendations || []).map(mapRecommendation));
      setPreferenceMessage(response.message || "");
      setLoadError("");
      if (user) {
        apiRequest("/ai/recommendations/history/")
          .then((records) => {
            if (!signal?.aborted) {
              setSavedStyles(Array.isArray(records) ? records : []);
            }
          })
          .catch(() => {});
      }
    } catch (error) {
      if (!signal?.aborted) {
        setLoadError(error.message || "Recommendations could not be loaded.");
        setRecommendations([]);
        setPreferenceMessage("");
      }
    } finally {
      if (!signal?.aborted) setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() =>
      requestRecommendations(initialPreferences, controller.signal),
    );
    return () => controller.abort();
  }, [requestRecommendations]);

  useEffect(() => {
    if (!user) {
      return;
    }
    const controller = new AbortController();
    apiRequest("/ai/recommendations/history/", { signal: controller.signal })
      .then((records) => {
        if (!controller.signal.aborted) setSavedStyles(Array.isArray(records) ? records : []);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSavedStylesError(error.message || "Saved styles could not be loaded.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setSavedStylesLoading(false);
      });
    return () => controller.abort();
  }, [user]);

  const visibleOutfits = useMemo(() => {
    if (activeCategory === "All Looks") return recommendations;
    const category = activeCategory.toLowerCase();
    return recommendations.filter(
      (product) =>
        product.tags.some((tag) => tag.toLowerCase() === category) ||
        product.category.toLowerCase() === category,
    );
  }, [activeCategory, recommendations]);

  const handlePreferenceChange = (event) => {
    const { name, value } = event.target;
    setPreferences((current) => ({ ...current, [name]: value }));
  };

  const handleGetRecommendations = (event) => {
    event.preventDefault();
    const selected = { ...preferences };
    setAppliedPreferences(selected);
    setActiveCategory("All Looks");
    setIsLoading(true);
    setLoadError("");
    setActionMessage("");
    void requestRecommendations(selected);
  };

  const handleToggleFavorite = (product) => {
    if (!toggleWishlist(product.id)) {
      setActionMessage("This product could not be saved to your wishlist.");
      return;
    }
    setActionMessage(
      wishlistIds.has(product.id)
        ? `${product.name} removed from your wishlist.`
        : `${product.name} saved to your wishlist.`,
    );
  };

  const handleAddToCart = async (product) => {
    if (product.sizes.length || product.colors.length || product.variants.length) {
      navigate(`/product/${product.slug}`);
      return;
    }

    try {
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
      setActionMessage(`${product.name} added to your cart.`);
    } catch (error) {
      setActionMessage(error.message || "This product could not be added to your cart.");
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    setLoadError("");
    setActionMessage("");
    void requestRecommendations(appliedPreferences);
  };

  const removeSavedStyle = async (recordId) => {
    try {
      await apiRequest(`/ai/recommendations/history/${recordId}/`, {
        method: "DELETE",
      });
      setSavedStyles((current) =>
        current.filter((record) => record.id !== recordId),
      );
      setActionMessage("Saved style removed.");
    } catch (error) {
      setSavedStylesError(error.message || "Saved style could not be removed.");
    }
  };

  return (
    <main className="min-w-0 flex-1 bg-[#fff9f2] text-[#21170f]">
      <RecommendationHero />
      <RecommendationPreferences
        preferences={preferences}
        onPreferenceChange={handlePreferenceChange}
        onSubmit={handleGetRecommendations}
        statusMessage={preferenceMessage}
      />

      <section
        aria-labelledby="outfit-recommendations-heading"
        className="mx-auto w-full max-w-[1240px] px-4 pb-2 pt-7 sm:px-6 sm:pt-8 lg:px-7"
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <h2
            id="outfit-recommendations-heading"
            className="font-display text-[25px] font-bold leading-tight tracking-[-0.4px] text-[#2d1c11] sm:text-[29px]"
          >
            Your Outfit Recommendations
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe6cc] px-3 py-1.5 text-[10px] font-semibold text-[#503419] sm:text-[11px]">
            <Sparkles size={13} aria-hidden="true" />
            Live catalog matches
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#604a36]">
          Results are ranked from your preferences and active product data. No external
          generative AI provider is configured for this feature.
        </p>

        <div
          role="group"
          aria-label="Filter outfit recommendations by category"
          className="mt-4 flex gap-2 overflow-x-auto pb-2 sm:mt-5 sm:justify-between sm:gap-3"
        >
          {categoryTabs.map(({ name, icon: Icon }) => {
            const isActive = activeCategory === name;
            return (
              <button
                type="button"
                key={name}
                aria-pressed={isActive}
                onClick={() => {
                  setActiveCategory(name);
                  setActionMessage("");
                }}
                className={`inline-flex min-h-9 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-[11px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] sm:min-w-[104px] sm:px-4 sm:text-xs ${
                  isActive
                    ? "bg-[#704316] text-white shadow-sm hover:bg-[#8a5827]"
                    : "bg-transparent text-[#302319] hover:bg-[#f4e4d4]"
                }`}
              >
                <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
                {name}
              </button>
            );
          })}
        </div>

        {actionMessage && (
          <p
            className="mt-2 text-xs font-medium text-[#704316]"
            role="status"
            aria-live="polite"
          >
            {actionMessage}
          </p>
        )}

        {loadError ? (
          <p role="alert" className="mt-4 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#8d2b24]">
            {loadError}
          </p>
        ) : isLoading ? (
          <p role="status" className="mt-4 text-sm text-[#604a36]">
            Loading catalog recommendations...
          </p>
        ) : visibleOutfits.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:gap-3.5">
            {visibleOutfits.map((product, index) => (
              <OutfitCard
                key={product.id}
                outfit={product}
                isFavorite={wishlistIds.has(product.id)}
                isAiPick={index === 0}
                requiresOptions={
                  Boolean(product.sizes.length || product.colors.length || product.variants.length)
                }
                onToggleFavorite={() => handleToggleFavorite(product)}
                onAddToCart={() => void handleAddToCart(product)}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-[#efdfcf] bg-[#fffaf5] p-6 text-center text-sm text-[#604a36]">
            {recommendations.length
              ? `No catalog products match the ${activeCategory} filter.`
              : "No active, available products match these preferences yet."}
          </p>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isLoading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#8a5a36] bg-transparent px-5 text-xs font-semibold text-[#3d2818] transition hover:bg-[#f5e5d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[196px] sm:text-sm"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh Recommendations
          </button>
        </div>
      </section>

      {user && (
        <section
          aria-labelledby="saved-styles-heading"
          className="mx-auto w-full max-w-[1240px] px-4 pb-8 pt-2 sm:px-6 lg:px-7"
        >
          <h2
            id="saved-styles-heading"
            className="font-display text-[25px] font-bold text-[#2d1c11]"
          >
            Saved Styles
          </h2>
          {savedStylesLoading ? (
            <p role="status" className="mt-4 text-sm text-[#604a36]">
              Loading saved styles...
            </p>
          ) : savedStylesError ? (
            <p role="alert" className="mt-4 rounded-xl bg-[#fff0ed] p-4 text-sm text-[#8d2b24]">
              {savedStylesError}
            </p>
          ) : savedStyles.length === 0 ? (
            <p className="mt-4 rounded-2xl border border-[#efdfcf] bg-[#fffaf5] p-6 text-center text-sm text-[#604a36]">
              No saved styles yet.
            </p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {savedStyles.map((record) => {
                const firstRecommendation = record.recommendations?.[0];
                const product = firstRecommendation
                  ? mapRecommendation(firstRecommendation)
                  : null;
                return (
                  <article
                    key={record.id}
                    className="overflow-hidden rounded-2xl border border-[#eadbc8] bg-[#fffaf5]"
                  >
                    {product?.mainImage ? (
                      <img
                        src={product.mainImage}
                        alt={product.name}
                        className="aspect-[4/4.5] w-full object-cover"
                      />
                    ) : (
                      <div className="grid aspect-[4/4.5] place-items-center bg-[#f6eadc] text-[#704316]">
                        <Shirt size={32} aria-hidden="true" />
                      </div>
                    )}
                    <div className="p-4">
                      <p className="font-display text-lg font-bold text-[#302319]">
                        {product?.name || "Saved outfit"}
                      </p>
                      <p className="mt-1 text-xs text-[#604a36]">
                        {record.preferences?.occasion || "Style"} / {record.preferences?.style || "Recommendation"}
                      </p>
                      {product && (
                        <button
                          type="button"
                          onClick={() => navigate(`/product/${product.slug}`)}
                          className="mt-3 inline-flex min-h-9 w-full items-center justify-center rounded-full border border-[#d6b98f] px-3 text-xs font-bold text-[#704316]"
                        >
                          View product
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => void removeSavedStyle(record.id)}
                        className="mt-2 inline-flex min-h-9 w-full items-center justify-center gap-2 rounded-full text-xs font-bold text-[#9a3f35]"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                        Remove saved style
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <div className="px-3 sm:px-5 lg:px-6">
        <VirtualTryOnBanner />
      </div>
    </main>
  );
}

export default AIRecommendationsPage;
