import { useEffect, useState } from "react";
import {
  Link,
  Route,
  Routes,
  useLocation,
  useParams,
} from "react-router-dom";
import SiteLayout from "./components/layout/SiteLayout.jsx";
import LoadingScreen from "./components/common/LoadingScreen/LoadingScreen.jsx";
import HeroSection from "./components/home/HeroSection.jsx";
import ShopByCategory from "./components/home/ShopByCategory.jsx";
import AIExperience from "./components/home/AIExperience.jsx";
import FeaturedProducts from "./components/home/FeaturedProducts.jsx";
import TrendingCollections from "./components/home/TrendingCollections.jsx";
import HowItWorks from "./components/home/HowItWorks.jsx";
import WelcomePopup from "./components/home/WelcomePopup.jsx";
import { ShopStateProvider } from "./context/ShopStateProvider.jsx";
import Login from "./pages/auth/Login.jsx";
import Signup from "./pages/auth/Signup.jsx";
import ShopAllProducts from "./pages/shop/ShopAllProducts.jsx";
import AboutPage from "./pages/about/AboutPage.jsx";
import ProductDetailsPage from "./pages/product/ProductDetailsPage.jsx";
import CartPage from "./pages/cart/CartPage.jsx";
import WishlistPage from "./pages/wishlist/WishlistPage.jsx";
import AIRecommendationsPage from "./pages/ai-recommendations/AIRecommendationsPage.jsx";
import VirtualTryOnPage from "./pages/virtual-try-on/VirtualTryOnPage.jsx";

function HomePage({ isLoading }) {
  return (
    <>
      <main
        className="flex flex-1 flex-col bg-[#fffaf6]"
        aria-busy={isLoading}
      >
        <HeroSection />
        <ShopByCategory />
        <AIExperience />
        <FeaturedProducts />
        <TrendingCollections />
        <HowItWorks />
      </main>
      {!isLoading && <WelcomePopup />}
      {isLoading && <LoadingScreen />}
    </>
  );
}

function UnavailablePage() {
  const { pathname } = useLocation();
  const pageName = pathname
    .split("/")
    .filter(Boolean)
    .pop()
    ?.split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return (
    <main className="flex flex-1 items-center justify-center bg-[#fffaf6] px-5 py-12 text-center text-[#21170f]">
      <div>
        <p className="font-display text-4xl font-bold text-[#a66b24]">
          Coming Soon
        </p>
        <h1 className="mt-3 text-2xl font-bold">
          {pageName || "This page"} is not available yet
        </h1>
        <p className="mt-2 text-sm text-[#594333]">
          This destination is planned, but has not been built yet.
        </p>
        <Link
          to="/"
          className="mt-5 inline-flex rounded-full bg-[#593719] px-6 py-3 font-semibold text-white hover:bg-[#754c2a] hover:text-white"
        >
          Return to Home
        </Link>
      </div>
    </main>
  );
}

function ShopPage({ initialCategory = "All" }) {
  const { pathname, search } = useLocation();
  const initialSearch = new URLSearchParams(search).get("search") ?? "";

  return (
    <ShopAllProducts
      key={`${pathname}${search}`}
      initialSearch={initialSearch}
      initialCategory={initialCategory}
    />
  );
}

function CategoryPage() {
  const { category } = useParams();
  const categoryName = {
    casual: "Casual",
    ethnic: "Ethnic",
    formal: "Formal",
    men: "Men",
    women: "Women",
  }[category.toLowerCase()];

  if (!categoryName) return <UnavailablePage />;
  return <ShopPage initialCategory={categoryName} />;
}

function App() {
  const [isLoading, setIsLoading] = useState(true);
  const { pathname } = useLocation();

  const handleNavigation = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest("a[href]");
    if (
      !link ||
      link.hasAttribute("download") ||
      (link.target && link.target !== "_self")
    ) {
      return;
    }

    const destination = new URL(link.href, window.location.href);
    if (
      destination.origin === window.location.origin &&
      (destination.pathname !== window.location.pathname ||
        destination.search !== window.location.search)
    ) {
      window.setTimeout(() => setIsLoading(true), 0);
    }
  };

  useEffect(() => {
    const loadingStartedAt = performance.now();
    let hideTimer;

    const hideWhenReady = () => {
      const remainingTime = Math.max(
        0,
        650 - (performance.now() - loadingStartedAt),
      );
      hideTimer = window.setTimeout(() => setIsLoading(false), remainingTime);
    };

    const fallbackTimer = window.setTimeout(() => setIsLoading(false), 10000);

    if (document.readyState === "complete") {
      hideWhenReady();
    } else {
      window.addEventListener("load", hideWhenReady, { once: true });
    }

    return () => {
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("load", hideWhenReady);
    };
  }, [pathname]);

  return (
    <ShopStateProvider>
      <div onClickCapture={handleNavigation}>
        <Routes>
          <Route element={<SiteLayout />}>
            <Route path="/" element={<HomePage isLoading={isLoading} />} />
            <Route path="/products" element={<ShopPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route path="/ai-stylist" element={<AIRecommendationsPage />} />
            <Route path="/virtual-try-on" element={<VirtualTryOnPage />} />
            <Route
              path="/categories/:category"
              element={<CategoryPage />}
            />
            <Route path="/product/:slug" element={<ProductDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="*" element={<UnavailablePage />} />
          </Route>
          <Route path="/signup" element={<Signup />} />
          <Route path="/login" element={<Login />} />
        </Routes>
      </div>
    </ShopStateProvider>
  );
}

export default App;
