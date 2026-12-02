import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import HowItWorks from "../../components/virtual-try-on/HowItWorks.jsx";
import OutfitSelector from "../../components/virtual-try-on/OutfitSelector.jsx";
import PhotoUploadPanel from "../../components/virtual-try-on/PhotoUploadPanel.jsx";
import TryOnPreview from "../../components/virtual-try-on/TryOnPreview.jsx";
import VirtualTryOnCTA from "../../components/virtual-try-on/VirtualTryOnCTA.jsx";
import VirtualTryOnFeatureCards from "../../components/virtual-try-on/VirtualTryOnFeatureCards.jsx";
import VirtualTryOnHero from "../../components/virtual-try-on/VirtualTryOnHero.jsx";
import { useAuth } from "../../context/useAuth.js";
import { fetchAllCatalogProducts, mapCatalogProduct } from "../../data/catalogProducts.js";
import { apiRequest } from "../../lib/apiClient.js";

function VirtualTryOnPage() {
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedOutfitId, setSelectedOutfitId] = useState(null);
  const [outfits, setOutfits] = useState([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [providerStatusLoaded, setProviderStatusLoaded] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [tryOnStatus, setTryOnStatus] = useState("idle");
  const [tryOnMessage, setTryOnMessage] = useState("");
  const [resultImageUrl, setResultImageUrl] = useState("");
  const photoPreviewUrlRef = useRef("");
  const workspaceRef = useRef(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      try {
        const catalogProducts = await fetchAllCatalogProducts(
          "/products/",
          controller.signal,
        );
        if (controller.signal.aborted) return;
        const availableOutfits = catalogProducts
          .map(mapCatalogProduct)
          .filter((product) => product.images.length > 0)
          .map((product, index) => ({
            ...product,
            image: product.images[0].src,
            previewIndex: index % 4,
            categoryLabels:
              product.category && product.category !== "Uncategorized"
                ? [product.category]
                : [],
          }));
        setOutfits(availableOutfits);
        setSelectedOutfitId(availableOutfits[0]?.id ?? null);
        setCatalogError("");
      } catch (error) {
        if (!controller.signal.aborted) {
          setCatalogError(error.message || "Products could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoadingProducts(false);
      }
    };

    void loadProducts();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/ai/status/")
      .then((response) => {
        if (!active) return;
        setProviderConfigured(
          response.virtual_try_on?.status === "configured",
        );
        setProviderError("");
        setProviderStatusLoaded(true);
      })
      .catch((error) => {
        if (active) {
          setProviderConfigured(false);
          setProviderError(error.message || "AI service status could not be checked.");
          setProviderStatusLoaded(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () => [
      "All",
      ...new Set(
        outfits
          .flatMap((outfit) => outfit.categoryLabels)
          .filter((category) => category !== "All"),
      ),
    ],
    [outfits],
  );
  const selectedOutfit = outfits.find((outfit) => outfit.id === selectedOutfitId);
  const visibleOutfits =
    activeCategory === "All"
      ? outfits
      : outfits.filter((outfit) =>
          outfit.categoryLabels.includes(activeCategory),
        );

  useEffect(
    () => () => {
      if (photoPreviewUrlRef.current) {
        URL.revokeObjectURL(photoPreviewUrlRef.current);
      }
    },
    [],
  );

  const resetTryOnState = () => {
    setTryOnStatus("idle");
    setTryOnMessage("");
    setResultImageUrl("");
  };

  const handlePhotoSelect = (file) => {
    if (!file) return;

    const supportedType = ["image/jpeg", "image/png"].includes(file.type);
    const supportedExtension = /\.(jpg|jpeg|png)$/i.test(file.name);
    if (!supportedType && !supportedExtension) {
      setPhotoError("Choose a JPG, JPEG, or PNG image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPhotoError("Choose an image that is 10 MB or smaller.");
      return;
    }

    resetTryOnState();
    if (photoPreviewUrlRef.current) {
      URL.revokeObjectURL(photoPreviewUrlRef.current);
    }

    const previewUrl = URL.createObjectURL(file);
    photoPreviewUrlRef.current = previewUrl;
    setPhotoPreviewUrl(previewUrl);
    setPhotoError("");
    setPhotoFile(file);
  };

  const handlePhotoPreviewError = (failedUrl) => {
    if (!failedUrl || failedUrl !== photoPreviewUrlRef.current) return;

    resetTryOnState();
    URL.revokeObjectURL(failedUrl);
    photoPreviewUrlRef.current = "";
    setPhotoPreviewUrl("");
    setPhotoFile(null);
    setPhotoError("This image could not be displayed. Choose a valid photo.");
  };

  const handleClearPhoto = () => {
    resetTryOnState();
    if (photoPreviewUrlRef.current) {
      URL.revokeObjectURL(photoPreviewUrlRef.current);
      photoPreviewUrlRef.current = "";
    }
    setPhotoPreviewUrl("");
    setPhotoFile(null);
    setPhotoError("");
  };

  const handleOutfitSelection = (outfitId) => {
    resetTryOnState();
    setSelectedOutfitId(outfitId);
  };

  const handleCategoryChange = (category) => {
    resetTryOnState();
    setActiveCategory(category);
    const categoryOutfits =
      category === "All"
        ? outfits
        : outfits.filter((outfit) =>
            outfit.categoryLabels.includes(category),
          );
    if (
      selectedOutfitId &&
      !categoryOutfits.some((outfit) => outfit.id === selectedOutfitId)
    ) {
      setSelectedOutfitId(categoryOutfits[0]?.id ?? null);
    }
  };

  const handleOutfitNavigation = (direction) => {
    if (!visibleOutfits.length) return;
    resetTryOnState();
    const currentIndex = visibleOutfits.findIndex(
      (outfit) => outfit.id === selectedOutfit?.id,
    );
    const nextIndex =
      currentIndex === -1
        ? direction > 0
          ? 0
          : visibleOutfits.length - 1
        : (currentIndex + direction + visibleOutfits.length) %
          visibleOutfits.length;
    setSelectedOutfitId(visibleOutfits[nextIndex].id);
  };

  const handleTryOnNow = async ({ scrollToWorkspace = false } = {}) => {
    if (scrollToWorkspace) {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
    if (!providerConfigured) {
      setTryOnStatus("unavailable");
      setTryOnMessage("Virtual try-on is unavailable until an AI provider is configured.");
      return;
    }
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (!photoFile) {
      setTryOnStatus("error");
      setTryOnMessage("Upload a photo before requesting a virtual try-on.");
      return;
    }
    if (!selectedOutfit) {
      setTryOnStatus("error");
      setTryOnMessage("Choose a catalog product before requesting a virtual try-on.");
      return;
    }

    setTryOnStatus("loading");
    setTryOnMessage("");
    setResultImageUrl("");
    const formData = new FormData();
    formData.append("input_image", photoFile);
    formData.append("product_id", String(selectedOutfit.catalogId));
    formData.append("garment_label", selectedOutfit.name);

    try {
      const response = await apiRequest("/ai/try-on/", {
        method: "POST",
        body: formData,
      });
      if (response.status === "completed" && response.result_url) {
        setResultImageUrl(response.result_url);
        setTryOnStatus("completed");
        setTryOnMessage("The connected provider returned a generated try-on image.");
      } else {
        setTryOnStatus(
          response.status === "unavailable" ? "unavailable" : "error",
        );
        setTryOnMessage(
          response.error_message ||
            "The provider did not return a generated try-on image.",
        );
      }
    } catch (error) {
      setTryOnStatus("error");
      setTryOnMessage(error.message || "Virtual try-on could not be completed.");
    }
  };

  const beginTryOn = (options) => {
    if (options?.scrollToWorkspace) {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
    if (!providerStatusLoaded) {
      setTryOnStatus("loading");
      setTryOnMessage("Checking virtual try-on provider availability...");
      return;
    }
    if (!providerConfigured) {
      setTryOnStatus("unavailable");
      setTryOnMessage("Virtual try-on is unavailable until an AI provider is configured.");
      return;
    }
    if (!user) {
      navigate("/login", { state: { from: location } });
      return;
    }
    void handleTryOnNow();
  };

  return (
    <main className="flex-1 bg-[#fffaf6]">
      <VirtualTryOnHero onTryOnNow={() => beginTryOn({ scrollToWorkspace: true })} />
      <HowItWorks />

      <section
        ref={workspaceRef}
        id="try-on-workspace"
        aria-label="Virtual try-on workspace"
        className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-3 px-5 pb-4 pt-2 sm:gap-4 sm:px-7 md:grid-cols-2 lg:grid-cols-[0.92fr_1.08fr_0.98fr] lg:px-10"
      >
        <PhotoUploadPanel
          fileName={photoFile?.name ?? ""}
          error={photoError}
          providerConfigured={providerConfigured}
          onClearPhoto={handleClearPhoto}
          onPhotoSelect={handlePhotoSelect}
        />
        <TryOnPreview
          selectedOutfit={selectedOutfit}
          outfits={visibleOutfits}
          photoPreviewUrl={photoPreviewUrl}
          resultImageUrl={resultImageUrl}
          providerConfigured={providerConfigured}
          tryOnStatus={tryOnStatus}
          tryOnMessage={tryOnMessage}
          onPhotoPreviewError={handlePhotoPreviewError}
          onSelectOutfit={handleOutfitSelection}
          onPrevious={() => handleOutfitNavigation(-1)}
          onNext={() => handleOutfitNavigation(1)}
          onTryOnNow={() => beginTryOn()}
        />
        <div className="md:col-span-2 lg:col-span-1">
          {catalogError ? (
            <p role="alert" className="rounded-xl bg-[#fff0ed] p-4 text-sm text-[#8d2b24]">
              {catalogError}
            </p>
          ) : isLoadingProducts ? (
            <p role="status" className="rounded-xl bg-[#fffaf5] p-4 text-sm text-[#604a36]">
              Loading products...
            </p>
          ) : (
            <OutfitSelector
              activeCategory={activeCategory}
              categories={categories}
              outfits={visibleOutfits}
              selectedOutfitId={selectedOutfitId}
              onCategoryChange={handleCategoryChange}
              onSelectOutfit={handleOutfitSelection}
            />
          )}
        </div>
      </section>

      {providerError && (
        <p role="status" className="mx-auto mb-4 max-w-3xl px-5 text-center text-xs text-[#8d3528]">
          Provider availability could not be confirmed: {providerError}
        </p>
      )}
      {!providerConfigured && !providerError && (
        <p role="status" className="mx-auto mb-4 max-w-3xl px-5 text-center text-xs text-[#705a46]">
          Virtual try-on is coming soon. Configure the backend provider before
          sending a photo; no photo is submitted while this message is shown.
        </p>
      )}

      <VirtualTryOnFeatureCards />
      <VirtualTryOnCTA
        onTryOnNow={() => beginTryOn({ scrollToWorkspace: true })}
      />
    </main>
  );
}

export default VirtualTryOnPage;
