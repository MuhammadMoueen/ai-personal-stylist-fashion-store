import { useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Plane,
  RefreshCw,
  Shirt,
  Sparkles,
  PartyPopper,
} from "lucide-react";
import OutfitCard from "../../components/ai-recommendations/OutfitCard.jsx";
import RecommendationHero from "../../components/ai-recommendations/RecommendationHero.jsx";
import RecommendationPreferences from "../../components/ai-recommendations/RecommendationPreferences.jsx";
import VirtualTryOnBanner from "../../components/ai-recommendations/VirtualTryOnBanner.jsx";
import { recommendationOutfits } from "../../components/ai-recommendations/recommendationData.js";
import { useShopState } from "../../context/useShopState.js";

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

function getPreferenceScore(outfit, preferences) {
  if (!preferences) return 0;

  return (
    Number(outfit.occasions.includes(preferences.occasion)) +
    Number(outfit.styles.includes(preferences.style)) +
    Number(outfit.seasons.includes(preferences.season)) +
    Number(outfit.colors.includes(preferences.color))
  );
}

function AIRecommendationsPage() {
  const [preferences, setPreferences] = useState(initialPreferences);
  const [appliedPreferences, setAppliedPreferences] = useState(null);
  const [activeCategory, setActiveCategory] = useState("All Looks");
  const [favoriteIds, setFavoriteIds] = useState(() => new Set());
  const [rotation, setRotation] = useState(0);
  const [preferenceMessage, setPreferenceMessage] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const { addRecommendationOutfitToCart } = useShopState();

  const visibleOutfits = useMemo(() => {
    const categoryMatches = recommendationOutfits.filter(
      (outfit) =>
        activeCategory === "All Looks" ||
        outfit.categories.includes(activeCategory),
    );
    const sorted = appliedPreferences
      ? [...categoryMatches].sort(
          (first, second) =>
            getPreferenceScore(second, appliedPreferences) -
            getPreferenceScore(first, appliedPreferences),
        )
      : categoryMatches;

    if (sorted.length < 2) return sorted;
    const start = rotation % sorted.length;
    return [...sorted.slice(start), ...sorted.slice(0, start)];
  }, [activeCategory, appliedPreferences, rotation]);

  const handlePreferenceChange = (event) => {
    const { name, value } = event.target;
    setPreferences((current) => ({ ...current, [name]: value }));
  };

  const handleGetRecommendations = (event) => {
    event.preventDefault();
    const selected = { ...preferences };
    setAppliedPreferences(selected);
    setActiveCategory("All Looks");
    setRotation(0);
    setPreferenceMessage(
      `Sample recommendations updated for ${selected.occasion}, ${selected.style}, ${selected.season}, and ${selected.color}.`,
    );
    setCartMessage("");
  };

  const handleToggleFavorite = (outfitId) => {
    setFavoriteIds((current) => {
      const next = new Set(current);
      if (next.has(outfitId)) next.delete(outfitId);
      else next.add(outfitId);
      return next;
    });
  };

  const handleAddToCart = (outfit) => {
    if (!addRecommendationOutfitToCart(outfit)) {
      setCartMessage(`${outfit.name} could not be added to your cart.`);
      return;
    }

    setCartMessage(`${outfit.name} added to your cart.`);
    setPreferenceMessage("");
  };

  const handleGenerateMore = () => {
    setRotation((current) => current + 1);
    setCartMessage("");
    setPreferenceMessage("Showing another arrangement of the sample looks.");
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
            Your AI Outfit Recommendations
          </h2>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe6cc] px-3 py-1.5 text-[10px] font-semibold text-[#503419] sm:text-[11px]">
            <Sparkles size={13} aria-hidden="true" />
            Generated for You
          </span>
        </div>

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
                  setRotation(0);
                  setCartMessage("");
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

        {cartMessage && (
          <p
            className="mt-2 text-xs font-medium text-[#704316]"
            role="status"
            aria-live="polite"
          >
            {cartMessage}
          </p>
        )}

        {visibleOutfits.length > 0 ? (
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4 lg:gap-3.5">
            {visibleOutfits.map((outfit, index) => (
              <OutfitCard
                key={outfit.id}
                outfit={outfit}
                isFavorite={favoriteIds.has(outfit.id)}
                isAiPick={
                  appliedPreferences
                    ? index === 0
                    : Boolean(outfit.isAiPick)
                }
                onToggleFavorite={() => handleToggleFavorite(outfit.id)}
                onAddToCart={() => handleAddToCart(outfit)}
              />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-2xl border border-[#efdfcf] bg-[#fffaf5] p-6 text-center text-sm text-[#604a36]">
            No outfits match this category yet.
          </p>
        )}

        <div className="mt-6 flex justify-center">
          <button
            type="button"
            onClick={handleGenerateMore}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#8a5a36] bg-transparent px-5 text-xs font-semibold text-[#3d2818] transition hover:bg-[#f5e5d6] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24] active:translate-y-px sm:min-w-[196px] sm:text-sm"
          >
            <RefreshCw size={15} aria-hidden="true" />
            Generate More Looks
          </button>
        </div>
      </section>

      <div className="px-3 sm:px-5 lg:px-6">
        <VirtualTryOnBanner />
      </div>
    </main>
  );
}

export default AIRecommendationsPage;
