import { useCallback, useEffect, useMemo, useState } from "react";
import {
  isProductAvailable,
  shopProducts,
} from "../data/shopProducts.js";
import { ShopStateContext } from "./ShopStateContext.js";

const CART_STORAGE_KEY = "ai-fashion-cart";
const WISHLIST_STORAGE_KEY = "ai-fashion-wishlist";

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

function readCartItems() {
  try {
    const stored = window.localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) return [];

    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) {
      throw new TypeError("Stored cart must be an array.");
    }

    return parsed
      .map((item) => {
        const productId = item.productId ?? item.product?.id;
        const savedRecommendation = getSavedRecommendationProduct(item);
        const product =
          savedRecommendation?.id === productId
            ? savedRecommendation
            : shopProducts.find((candidate) => candidate.id === productId);
        if (!product || !Number.isInteger(item.quantity) || item.quantity < 1) {
          return null;
        }

        const color = item.color ?? null;
        const size = item.size ?? null;
        if (
          (product.colors.length > 0 && !product.colors.includes(color)) ||
          (product.sizes.length > 0 && !product.sizes.includes(size))
        ) {
          return null;
        }

        return {
          product,
          quantity: item.quantity,
          color,
          size,
          price:
            Number.isFinite(item.price) && item.price >= 0
              ? item.price
              : product.price,
        };
      })
      .filter(Boolean);
  } catch (error) {
    console.error("Could not load the saved cart from local storage.", error);
    return [];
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
        parsed.filter((id) => shopProducts.some((product) => product.id === id)),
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

export function ShopStateProvider({ children }) {
  const [cartItems, setCartItems] = useState(readCartItems);
  const [wishlistIds, setWishlistIds] = useState(readWishlistIds);

  useEffect(() => {
    saveToStorage(
      CART_STORAGE_KEY,
      cartItems.map(({ product, quantity, color, size, price }) => {
        const item = {
          productId: product.id,
          quantity,
          color,
          size,
          price,
        };
        if (product.type === "recommendation-outfit") {
          item.productSnapshot = product;
        }
        return item;
      }),
    );
  }, [cartItems]);

  useEffect(() => {
    saveToStorage(WISHLIST_STORAGE_KEY, wishlistIds);
  }, [wishlistIds]);

  const addToCart = useCallback((product, options = {}) => {
    const validProduct = shopProducts.find(
      (item) => item.id === product?.id,
    );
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

    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) =>
          item.product.id === validProduct.id &&
          (item.color ?? null) === color &&
          (item.size ?? null) === size,
      );

      if (existingItem) {
        return currentItems.map((item) =>
          item.product.id === validProduct.id &&
          (item.color ?? null) === color &&
          (item.size ?? null) === size
            ? {
                ...item,
                quantity: item.quantity + quantity,
                price: validProduct.price,
              }
            : item,
        );
      }

      return [
        ...currentItems,
        {
          product: validProduct,
          quantity,
          color,
          size,
          price: validProduct.price,
        },
      ];
    });

    return true;
  }, []);

  const addRecommendationOutfitToCart = useCallback((outfit) => {
    const product = createRecommendationCartProduct(outfit);
    if (!product) return false;

    setCartItems((currentItems) => {
      const existingItem = currentItems.find(
        (item) => item.product.id === product.id,
      );
      if (existingItem) {
        return currentItems.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1, price: product.price }
            : item,
        );
      }

      return [
        ...currentItems,
        {
          product,
          quantity: 1,
          color: null,
          size: null,
          price: product.price,
        },
      ];
    });

    return true;
  }, []);

  const removeFromCart = useCallback((productId, color, size) => {
    setCartItems((currentItems) =>
      currentItems.filter(
        (item) =>
          item.product.id !== productId ||
          (item.color ?? null) !== (color ?? null) ||
          (item.size ?? null) !== (size ?? null),
      ),
    );
  }, []);

  const updateCartQuantity = useCallback(
    (productId, color, size, quantity) => {
      if (!Number.isInteger(quantity) || quantity < 1) return false;

      setCartItems((currentItems) =>
        currentItems.map((item) =>
          item.product.id === productId &&
          (item.color ?? null) === (color ?? null) &&
          (item.size ?? null) === (size ?? null)
            ? { ...item, quantity }
            : item,
        ),
      );
      return true;
    },
    [],
  );

  const toggleWishlist = useCallback((productId) => {
    if (!shopProducts.some((product) => product.id === productId)) return false;

    setWishlistIds((currentIds) =>
      currentIds.includes(productId)
        ? currentIds.filter((id) => id !== productId)
        : [...currentIds, productId],
    );

    return true;
  }, []);

  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const wishlistIdSet = useMemo(() => new Set(wishlistIds), [wishlistIds]);
  const value = useMemo(
    () => ({
      addToCart,
      addRecommendationOutfitToCart,
      cartItems,
      cartCount,
      removeFromCart,
      toggleWishlist,
      updateCartQuantity,
      wishlistCount: wishlistIds.length,
      wishlistIds: wishlistIdSet,
    }),
    [
      addToCart,
      addRecommendationOutfitToCart,
      cartCount,
      cartItems,
      removeFromCart,
      toggleWishlist,
      updateCartQuantity,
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
