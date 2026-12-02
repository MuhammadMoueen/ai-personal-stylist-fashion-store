import { useCallback, useEffect, useMemo, useState } from "react";
import { isProductAvailable } from "../data/shopProducts.js";
import {
  cartDemoProducts,
  initialCartItems,
} from "../data/cartDemoData.js";
import { mapCatalogProduct } from "../data/catalogProducts.js";
import { useAuth } from "./useAuth.js";
import { ShopStateContext } from "./ShopStateContext.js";
import { apiRequest, resolveMediaUrl } from "../lib/apiClient.js";

const CART_STORAGE_KEY = "ai-fashion-cart";
const WISHLIST_STORAGE_KEY = "ai-fashion-wishlist";

function isCatalogWishlistId(id) {
  return (
    typeof id === "string" &&
    /^catalog:[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)
  );
}

function isLegacyProductId(id) {
  return typeof id === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
}

function getSavedCatalogProduct(item) {
  const product = item?.productSnapshot;
  if (
    product?.type !== "catalog" ||
    !Number.isInteger(product.catalogId) ||
    typeof product.id !== "string" ||
    typeof product.slug !== "string" ||
    typeof product.name !== "string" ||
    !Number.isFinite(product.price) ||
    !Array.isArray(product.images) ||
    !Array.isArray(product.colors) ||
    !Array.isArray(product.sizes)
  ) {
    return null;
  }
  return product;
}

function getSavedRecommendationProduct(item) {
  const savedProduct = item?.productSnapshot;
  const image = savedProduct?.images?.[0];
  if (
    savedProduct?.type !== "recommendation-outfit" ||
    typeof savedProduct.id !== "string" ||
    !savedProduct.id.startsWith("ai-outfit-") ||
    typeof savedProduct.name !== "string" ||
    !Number.isFinite(savedProduct.price) ||
    savedProduct.price < 0 ||
    typeof image?.src !== "string" ||
    !image.src
  ) {
    return null;
  }

  return {
    id: savedProduct.id,
    slug: savedProduct.id,
    type: "recommendation-outfit",
    name: savedProduct.name,
    category: "AI Outfit",
    price: savedProduct.price,
    images: [{ src: image.src, alt: image.alt || savedProduct.name }],
    colors: [],
    sizes: [],
    stock: { available: true, quantity: null },
  };
}

function createRecommendationCartProduct(outfit) {
  if (
    typeof outfit?.id !== "string" ||
    !outfit.id.startsWith("ai-outfit-") ||
    typeof outfit.name !== "string" ||
    !Number.isFinite(outfit.price) ||
    outfit.price < 0 ||
    typeof outfit.mainImage !== "string" ||
    !outfit.mainImage
  ) {
    return null;
  }

  return {
    id: outfit.id,
    slug: outfit.id,
    type: "recommendation-outfit",
    name: outfit.name,
    category: "AI Outfit",
    price: outfit.price,
    images: [{ src: outfit.mainImage, alt: `${outfit.name} outfit` }],
    colors: [],
    sizes: [],
    stock: { available: true, quantity: null },
  };
}

function readLocalCartData() {
  try {
    const stored = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) {
      return {
        items: initialCartItems
          .map((item) => {
            const product = cartDemoProducts.find(
              (candidate) => candidate.id === item.productId,
            );
            return product
              ? {
                  product,
                  quantity: item.quantity,
                  color: item.color,
                  size: item.size,
                  price: item.price,
                }
              : null;
          })
          .filter(Boolean),
        pending: [],
        error: "",
      };
    }

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      throw new TypeError("Stored cart must be an array.");
    }

    const items = [];
    const pending = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const productId = item.productId ?? item.product?.id;
      const savedRecommendation = getSavedRecommendationProduct(item);
      const savedCatalogProduct = getSavedCatalogProduct(item);
      const product =
        savedRecommendation?.id === productId
          ? savedRecommendation
          : savedCatalogProduct?.id === productId
            ? savedCatalogProduct
            : cartDemoProducts.find((candidate) => candidate.id === productId) ??
              null;
      if (!Number.isInteger(item.quantity) || item.quantity < 1) {
        continue;
      }
      if (!product) {
        if (isLegacyProductId(productId)) pending.push(item);
        continue;
      }

      const color = item.color ?? null;
      const size = item.size ?? null;
      if (
        (product.colors.length > 0 && !product.colors.includes(color)) ||
        (product.sizes.length > 0 && !product.sizes.includes(size))
      ) {
        continue;
      }

      items.push({
        product,
        quantity: item.quantity,
        color,
        size,
        price:
          Number.isFinite(item.price) && item.price >= 0
            ? item.price
            : product.price,
      });
    }
    return { items, pending, error: "" };
  } catch (error) {
    console.error("Could not load the saved cart from local storage.", error);
    return { items: [], pending: [], error: "The saved cart could not be loaded." };
  }
}

function readWishlistIds() {
  try {
    const stored = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      throw new TypeError("Stored wishlist must be an array.");
    }

    return [
      ...new Set(
        parsed.filter(
          (id) => isLegacyProductId(id) || isCatalogWishlistId(id),
        ),
      ),
    ];
  } catch (error) {
    console.error("Could not load the saved wishlist from local storage.", error);
    return [];
  }
}

function saveToStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key} to local storage.`, error);
  }
}

function getCatalogCartItems(cart) {
  return (cart?.items ?? []).map((item) => {
    const imageUrl = resolveMediaUrl(item.product_image_url);
    const price = Number(item.effective_unit_price);
    return {
      product: {
        id: `catalog-${item.product}`,
        catalogId: item.product,
        slug: item.product_slug,
        type: "catalog",
        name: item.product_name,
        price: Number.isFinite(price) ? price : 0,
        images: imageUrl
          ? [{ src: imageUrl, alt: item.product_image_alt || item.product_name }]
          : [],
        colors: [],
        sizes: [],
        stock: { available: true, quantity: null },
      },
      quantity: item.quantity,
      color: item.color || null,
      size: item.size || null,
      price: Number.isFinite(price) ? price : 0,
      catalogItemId: item.id,
      catalogVariantId: item.variant,
      catalogProductId: item.product,
    };
  });
}

export function ShopStateProvider({ children }) {
  const { user } = useAuth();
  const [localCartState, setLocalCartState] = useState(readLocalCartData);
  const localCartItems = localCartState.items;
  const [wishlistIds, setWishlistIds] = useState(readWishlistIds);
  const [catalogCartState, setCatalogCartState] = useState({
    userId: null,
    data: null,
    error: "",
  });
  const catalogCart =
    user && catalogCartState.userId === user.id ? catalogCartState.data : null;
  const catalogCartError =
    user && catalogCartState.userId === user.id ? catalogCartState.error : "";
  const catalogCartLoading = Boolean(
    user && catalogCartState.userId !== user.id,
  );
  const pendingCartKey = localCartState.pending
    .map((item, index) => {
      const productId = item.productId ?? item.product?.id;
      return `${index}:${productId}:${item.color || ""}:${item.size || ""}`;
    })
    .join("|");
  const localCartLoading = Boolean(
    localCartState.pending.length && !localCartState.error,
  );

  useEffect(() => {
    if (!pendingCartKey) return undefined;

    const controller = new AbortController();
    const pending = localCartState.pending;
    const restoreLegacyItems = async () => {
      const results = await Promise.allSettled(
        pending.map(async (record) => {
          const productId = record.productId ?? record.product?.id;
          const response = await apiRequest(
            `/products/?legacy_id=${encodeURIComponent(productId)}`,
            { signal: controller.signal },
          );
          const products = Array.isArray(response)
            ? response
            : response.results || [];
          const catalogProduct = products.find(
            (product) => product.legacy_id === productId,
          );
          if (!catalogProduct) {
            throw new Error(`Saved product "${productId}" is no longer available.`);
          }

          const product = mapCatalogProduct(catalogProduct);
          const color = record.color ?? null;
          const size = record.size ?? null;
          if (
            (product.colors.length > 0 && !product.colors.includes(color)) ||
            (product.sizes.length > 0 && !product.sizes.includes(size))
          ) {
            throw new Error(`Saved options for "${product.name}" are no longer available.`);
          }
          return {
            record,
            item: {
              product,
              quantity: record.quantity,
              color,
              size,
              price:
                Number.isFinite(record.price) && record.price >= 0
                  ? record.price
                  : product.price,
            },
          };
        }),
      );

      if (controller.signal.aborted) return;
      const restored = results.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      );
      const restoredRecords = new Set(restored.map(({ record }) => record));
      const restoreErrors = results
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason.message);

      setLocalCartState((current) => ({
        items: [
          ...current.items,
          ...restored.map(({ item }) => item),
        ],
        pending: current.pending.filter((record) => !restoredRecords.has(record)),
        error: restoreErrors.join(" "),
      }));
    };

    void restoreLegacyItems();
    return () => controller.abort();
  }, [localCartState.pending, pendingCartKey]);

  useEffect(() => {
    const clearSessionState = () => {
      setLocalCartState({ items: [], pending: [], error: "" });
      setWishlistIds([]);
      setCatalogCartState({ userId: null, data: null, error: "" });
    };
    window.addEventListener("ai-fashion:session-ended", clearSessionState);
    return () =>
      window.removeEventListener("ai-fashion:session-ended", clearSessionState);
  }, []);

  useEffect(() => {
    if (!user) return undefined;
    let active = true;
    apiRequest("/cart/")
      .then((response) => {
        if (active) {
          setCatalogCartState({ userId: user.id, data: response, error: "" });
        }
      })
      .catch((error) => {
        if (active) {
          setCatalogCartState({
            userId: user.id,
            data: null,
            error: error.message,
          });
        }
      });

    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    saveToStorage(
      CART_STORAGE_KEY,
      [
        ...localCartItems.map(({ product, quantity, color, size, price }) => {
          const item = {
            productId: product.id,
            quantity,
            color,
            size,
            price,
          };
          if (
            product.type === "recommendation-outfit" ||
            product.type === "catalog"
          ) {
            item.productSnapshot = product;
          }
          return item;
        }),
        ...localCartState.pending,
      ],
    );
  }, [localCartItems, localCartState.pending]);

  useEffect(() => {
    saveToStorage(WISHLIST_STORAGE_KEY, wishlistIds);
  }, [wishlistIds]);

  const addToCart = useCallback((product, options = {}) => {
    const validProduct = product?.type === "catalog" ? product : null;
    const { quantity = 1, color = null, size = null } = options;
    if (
      !validProduct ||
      !isProductAvailable(validProduct) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      (validProduct.colors.length > 0 && !color) ||
      (validProduct.sizes.length > 0 && !size) ||
      (color && !validProduct.colors.includes(color)) ||
      (size && !validProduct.sizes.includes(size))
    ) {
      return false;
    }

    setLocalCartState((current) => {
      const currentItems = current.items;
      const existingItem = currentItems.find(
        (item) =>
          item.product.id === validProduct.id &&
          (item.color ?? null) === color &&
          (item.size ?? null) === size,
      );

      if (existingItem) {
        return {
          ...current,
          items: currentItems.map((item) =>
            item.product.id === validProduct.id &&
            (item.color ?? null) === color &&
            (item.size ?? null) === size
              ? {
                  ...item,
                  quantity: item.quantity + quantity,
                  price: validProduct.price,
                }
              : item,
          ),
        };
      }

      return {
        ...current,
        items: [
          ...currentItems,
          {
              product: validProduct,
              quantity,
              color,
              size,
              price: validProduct.price,
          },
        ],
      };
    });

    return true;
  }, []);

  const addCatalogItemToCart = useCallback(
    async (item) => {
      if (!user) throw new Error("Sign in to add catalog products to your cart.");
      const response = await apiRequest("/cart/items/", {
        method: "POST",
        body: item,
      });
      setCatalogCartState({ userId: user.id, data: response, error: "" });
      return response;
    },
    [user],
  );

  const addRecommendationOutfitToCart = useCallback((outfit) => {
    const product = createRecommendationCartProduct(outfit);
    if (!product) return false;

    setLocalCartState((current) => {
      const currentItems = current.items;
      const existingItem = currentItems.find(
        (item) => item.product.id === product.id,
      );
      if (existingItem) {
        return {
          ...current,
          items: currentItems.map((item) =>
            item.product.id === product.id
              ? { ...item, quantity: item.quantity + 1, price: product.price }
              : item,
          ),
        };
      }

      return {
        ...current,
        items: [
          ...currentItems,
          {
            product,
            quantity: 1,
            color: null,
            size: null,
            price: product.price,
          },
        ],
      };
    });

    return true;
  }, []);

  const removeFromCart = useCallback((productId, color, size) => {
    setLocalCartState((current) => ({
      ...current,
      items: current.items.filter(
        (item) =>
          item.product.id !== productId ||
          (item.color ?? null) !== (color ?? null) ||
          (item.size ?? null) !== (size ?? null),
      ),
    }));
  }, []);

  const updateCartQuantity = useCallback(
    (productId, color, size, quantity) => {
      if (!Number.isInteger(quantity) || quantity < 1) return false;

      setLocalCartState((current) => ({
        ...current,
        items: current.items.map((item) =>
          item.product.id === productId &&
          (item.color ?? null) === (color ?? null) &&
          (item.size ?? null) === (size ?? null)
            ? { ...item, quantity }
            : item,
        ),
      }));
      return true;
    },
    [],
  );

  const updateCatalogCartItemQuantity = useCallback(
    async (itemId, quantity) => {
      if (!Number.isInteger(quantity) || quantity < 1) return false;
      const response = await apiRequest(`/cart/items/${itemId}/`, {
        method: "PATCH",
        body: { quantity },
      });
      setCatalogCartState({ userId: user.id, data: response, error: "" });
      return true;
    },
    [user],
  );

  const removeCatalogCartItem = useCallback(
    async (itemId) => {
      const response = await apiRequest(`/cart/items/${itemId}/`, {
        method: "DELETE",
      });
      setCatalogCartState({ userId: user.id, data: response, error: "" });
    },
    [user],
  );

  const clearCatalogCartState = useCallback(() => {
    setCatalogCartState({
      userId: user.id,
      data: { items: [], subtotal: "0.00" },
      error: "",
    });
  }, [user]);

  const refreshCatalogCart = useCallback(async () => {
    if (!user) return;
    const response = await apiRequest("/cart/");
    setCatalogCartState({ userId: user.id, data: response, error: "" });
    return response;
  }, [user]);

  const toggleWishlist = useCallback((productId) => {
    if (!isLegacyProductId(productId) && !isCatalogWishlistId(productId)) {
      return false;
    }

    setWishlistIds((currentIds) =>
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId],
    );

    return true;
  }, []);

  const cartItems = user
    ? getCatalogCartItems(catalogCart)
    : localCartItems;
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const wishlistIdSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const value = useMemo(
    () => ({
      addCatalogItemToCart,
      addToCart,
      addRecommendationOutfitToCart,
      catalogCartError,
      catalogCartLoading,
      cartItems,
      cartCount,
      clearCatalogCartState,
      isCatalogCart: Boolean(user),
      localCartError: localCartState.error,
      localCartLoading,
      refreshCatalogCart,
      removeCatalogCartItem,
      removeFromCart,
      toggleWishlist,
      updateCatalogCartItemQuantity,
      updateCartQuantity,
      wishlistCount: wishlistIds.length,
      wishlistIds: wishlistIdSet,
    }),
    [
      addCatalogItemToCart,
      addToCart,
      addRecommendationOutfitToCart,
      catalogCartError,
      catalogCartLoading,
      cartCount,
      cartItems,
      clearCatalogCartState,
      localCartState.error,
      localCartLoading,
      refreshCatalogCart,
      removeCatalogCartItem,
      removeFromCart,
      toggleWishlist,
      updateCatalogCartItemQuantity,
      updateCartQuantity,
      user,
      wishlistIds.length,
      wishlistIdSet,
    ],
  );

  return (
    <ShopStateContext.Provider value={value}>
      {children}
    </ShopStateContext.Provider>
  );
}
