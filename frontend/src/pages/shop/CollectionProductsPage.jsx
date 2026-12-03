import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import ShopProductCard from "../../components/shop/ShopProductCard.jsx";
import { useAuth } from "../../context/useAuth.js";
import { useShopState } from "../../context/useShopState.js";
import {
  fetchAllCatalogProducts,
  mapCatalogProduct,
} from "../../data/catalogProducts.js";
import { isProductAvailable } from "../../data/shopProducts.js";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

function CollectionProductsPage() {
  const { slug } = useParams();
  const [collection, setCollection] = useState(null);
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");
  const notificationTimer = useRef(null);
  const { addCatalogItemToCart, addToCart, toggleWishlist, wishlistIds } =
    useShopState();
  const { user } = useAuth();

  useEffect(
    () => () => window.clearTimeout(notificationTimer.current),
    [],
  );

  useEffect(() => {
    const controller = new AbortController();

    const loadCollection = async () => {
      setIsLoading(true);
      setError("");
      try {
        const [collectionResponse, productResults] = await Promise.all([
          apiRequest(`/collections/${encodeURIComponent(slug)}/`, {
            signal: controller.signal,
          }),
          fetchAllCatalogProducts(
            `/products/?collection=${encodeURIComponent(slug)}`,
            controller.signal,
          ),
        ]);
        if (controller.signal.aborted) return;
        setCollection(collectionResponse);
        setProducts(productResults.map(mapCatalogProduct));
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setError(loadError.message || "This collection could not be loaded.");
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void loadCollection();
    return () => controller.abort();
  }, [slug]);

  const announce = (message) => {
    setNotification(message);
    window.clearTimeout(notificationTimer.current);
    notificationTimer.current = window.setTimeout(
      () => setNotification(""),
      3000,
    );
  };

  const handleAddToCart = (product) => {
    if (!isProductAvailable(product)) {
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
    add().catch((addError) => announce(addError.message));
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

  if (isLoading) {
    return (
      <main
        aria-busy="true"
        className="flex min-h-[50vh] flex-1 items-center justify-center bg-[#fffaf6] px-5 text-sm text-[#694e35]"
      >
        Loading collection...
      </main>
    );
  }

  if (error || !collection) {
    return (
      <main className="flex min-h-[50vh] flex-1 flex-col items-center justify-center bg-[#fffaf6] px-5 text-center">
        <p role="alert" className="text-sm font-semibold text-[#9a3f35]">
          {error || "This collection is unavailable."}
        </p>
        <Link
          to="/collections"
          className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[#704316] px-5 text-sm font-bold text-white"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All collections
        </Link>
      </main>
    );
  }

  const banner = resolveMediaUrl(collection.banner);

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#342113]">
      <section className="relative isolate flex min-h-[190px] items-center overflow-hidden bg-[#f2dfca] px-5 py-10 sm:min-h-[230px] sm:px-8 lg:px-14">
        {banner && (
          <img
            src={banner}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 -z-20 h-full w-full object-cover"
          />
        )}
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-gradient-to-r from-[#fff5e8]/95 via-[#fff1e0]/80 to-[#fff1e0]/20"
        />
        <div className="mx-auto w-full max-w-[1360px]">
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#704316]"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            All collections
          </Link>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#302319] sm:text-4xl">
            {collection.name}
          </h1>
          {collection.description && (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#604f40]">
              {collection.description}
            </p>
          )}
        </div>
      </section>

      <section
        aria-labelledby="collection-products-heading"
        className="mx-auto w-full max-w-[1360px] px-5 py-8 sm:px-8 sm:py-10 lg:px-14"
      >
        <h2
          id="collection-products-heading"
          className="font-display text-xl font-bold text-[#302319] sm:text-2xl"
        >
          {collection.name} Products
        </h2>
        {products.length === 0 ? (
          <p className="mt-6 rounded-[14px] border border-[#eadbc8] bg-white px-4 py-8 text-center text-sm text-[#694e35]">
            No products have been assigned to this collection yet.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {products.map((product) => (
              <ShopProductCard
                key={product.id}
                product={product}
                viewMode="grid"
                isWishlisted={wishlistIds.has(product.id)}
                onToggleWishlist={() => handleToggleWishlist(product)}
                onAddToCart={() => handleAddToCart(product)}
              />
            ))}
          </div>
        )}
      </section>

      {notification && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-[60] max-w-[calc(100vw-2.5rem)] rounded-xl border border-[#e7d8c8] bg-[#fffdfa] px-4 py-3 text-sm font-medium text-[#593719] shadow-lg"
        >
          {notification}
        </div>
      )}
    </main>
  );
}

export default CollectionProductsPage;
