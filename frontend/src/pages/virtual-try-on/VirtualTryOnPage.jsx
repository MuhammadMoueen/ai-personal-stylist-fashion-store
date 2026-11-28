import { useEffect, useRef, useState } from "react";
import HowItWorks from "../../components/virtual-try-on/HowItWorks.jsx";
import OutfitSelector from "../../components/virtual-try-on/OutfitSelector.jsx";
import PhotoUploadPanel from "../../components/virtual-try-on/PhotoUploadPanel.jsx";
import TryOnPreview from "../../components/virtual-try-on/TryOnPreview.jsx";
import VirtualTryOnCTA from "../../components/virtual-try-on/VirtualTryOnCTA.jsx";
import VirtualTryOnFeatureCards from "../../components/virtual-try-on/VirtualTryOnFeatureCards.jsx";
import VirtualTryOnHero from "../../components/virtual-try-on/VirtualTryOnHero.jsx";
import {
  outfitCategories,
  virtualTryOnOutfits,
} from "../../components/virtual-try-on/virtualTryOnData.js";

function VirtualTryOnPage() {
  const [activeCategory, setActiveCategory] = useState(outfitCategories[0]);
  const [selectedOutfitId, setSelectedOutfitId] = useState(
    virtualTryOnOutfits[0].id,
  );
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState("");
  const [photoError, setPhotoError] = useState("");
  const [tryOnStatus, setTryOnStatus] = useState("idle");
  const [tryOnMessage, setTryOnMessage] = useState("");
  const photoPreviewUrlRef = useRef("");
  const tryOnTimerRef = useRef(null);
  const workspaceRef = useRef(null);

  const selectedOutfit = virtualTryOnOutfits.find(
    (outfit) => outfit.id === selectedOutfitId,
  );
  const visibleOutfits =
    activeCategory === "All"
      ? virtualTryOnOutfits
      : virtualTryOnOutfits.filter((outfit) =>
          outfit.categoryLabels.includes(activeCategory),
        );

  useEffect(
    () => () => {
      if (photoPreviewUrlRef.current) {
        URL.revokeObjectURL(photoPreviewUrlRef.current);
      }
      if (tryOnTimerRef.current !== null) {
        window.clearTimeout(tryOnTimerRef.current);
      }
    },
    [],
  );

  const resetTryOnState = () => {
    if (tryOnTimerRef.current !== null) {
      window.clearTimeout(tryOnTimerRef.current);
      tryOnTimerRef.current = null;
    }
    setTryOnStatus("idle");
    setTryOnMessage("");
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
    setSelectedOutfitId((currentId) =>
      currentId === outfitId ? null : outfitId,
    );
  };

  const handleCategoryChange = (category) => {
    resetTryOnState();
    setActiveCategory(category);
    const categoryOutfits =
      category === "All"
        ? virtualTryOnOutfits
        : virtualTryOnOutfits.filter((outfit) =>
            outfit.categoryLabels.includes(category),
          );

    if (
      selectedOutfitId !== null &&
      !categoryOutfits.some((outfit) => outfit.id === selectedOutfitId)
    ) {
      setSelectedOutfitId(categoryOutfits[0]?.id ?? null);
    }
  };

  const handleOutfitNavigation = (direction) => {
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

  const handleTryOnNow = ({ scrollToWorkspace = false } = {}) => {
    if (tryOnTimerRef.current !== null) {
      window.clearTimeout(tryOnTimerRef.current);
      tryOnTimerRef.current = null;
    }
    setTryOnMessage("");
    if (scrollToWorkspace) {
      workspaceRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }

    const missingRequirements = [];
    if (!photoFile || !photoPreviewUrl) missingRequirements.push("upload a photo");
    if (!selectedOutfit) missingRequirements.push("choose an outfit");

    if (missingRequirements.length > 0) {
      setTryOnStatus("error");
      setTryOnMessage(
          `Please ${missingRequirements.join(" and ")} before starting the demo preview.`,
      );
      return;
    }

    setTryOnStatus("loading");
    tryOnTimerRef.current = window.setTimeout(() => {
      tryOnTimerRef.current = null;
      setTryOnStatus("demo");
      setTryOnMessage(
          `Local demo state: showing your photo and ${selectedOutfit.name} separately. No AI-generated try-on image was created.`,
      );
    }, 1500);
  };

  return (
    <main className="flex-1 bg-[#fffaf6]">
      <VirtualTryOnHero
        onTryOnNow={() => handleTryOnNow({ scrollToWorkspace: true })}
      />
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
          onClearPhoto={handleClearPhoto}
          onPhotoSelect={handlePhotoSelect}
        />
        <TryOnPreview
          selectedOutfit={selectedOutfit}
          outfits={visibleOutfits}
          photoPreviewUrl={photoPreviewUrl}
          tryOnStatus={tryOnStatus}
          tryOnMessage={tryOnMessage}
          onPhotoPreviewError={handlePhotoPreviewError}
          onSelectOutfit={handleOutfitSelection}
          onPrevious={() => handleOutfitNavigation(-1)}
          onNext={() => handleOutfitNavigation(1)}
          onTryOnNow={handleTryOnNow}
        />
        <div className="md:col-span-2 lg:col-span-1">
          <OutfitSelector
            activeCategory={activeCategory}
            outfits={visibleOutfits}
            selectedOutfitId={selectedOutfitId}
            onCategoryChange={handleCategoryChange}
            onSelectOutfit={handleOutfitSelection}
          />
        </div>
      </section>

      <VirtualTryOnFeatureCards />
      <VirtualTryOnCTA
        onTryOnNow={() => handleTryOnNow({ scrollToWorkspace: true })}
      />
    </main>
  );
}

export default VirtualTryOnPage;
