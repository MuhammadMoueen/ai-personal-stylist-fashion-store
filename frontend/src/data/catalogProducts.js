import { apiRequest, resolveMediaUrl } from "../lib/apiClient.js";
import { parseOptionalNumber } from "../lib/numberFormat.js";

export function mapCatalogProduct(product) {
  const storefrontData =
    product.storefront_data && typeof product.storefront_data === "object"
      ? product.storefront_data
      : {};
  const variants = Array.isArray(product.variants) ? product.variants : [];
  const productColors = Array.isArray(product.colors) ? product.colors : [];
  const productSizes = Array.isArray(product.sizes) ? product.sizes : [];
  const activeVariants = variants.filter((variant) => variant?.is_active);
  const colors = [
    ...new Set(
      [...productColors, ...activeVariants.map((variant) => variant.color)]
        .filter(Boolean),
    ),
  ];
  const sizes = [
    ...new Set(
      [...productSizes, ...activeVariants.map((variant) => variant.size)]
        .filter(Boolean),
    ),
  ];
  const regularPrice = parseOptionalNumber(product.regular_price);
  const price =
    parseOptionalNumber(product.effective_price) ??
    parseOptionalNumber(product.sale_price) ??
    regularPrice;
  const originalPrice = regularPrice;
  const images = (Array.isArray(product.images) ? product.images : [])
    .map((image) => ({
      src: resolveMediaUrl(image.image),
      alt: image.alt_text || product.name,
    }))
    .filter((image) => image.src);
  const stockIsTracked = product.stock_is_tracked !== false;
  const hasLiveRating =
    Object.prototype.hasOwnProperty.call(product, "average_rating") &&
    Object.prototype.hasOwnProperty.call(product, "review_count");
  const ratingValue = hasLiveRating
    ? product.average_rating
    : storefrontData.rating;
  const reviewCountValue = hasLiveRating
    ? product.review_count
    : storefrontData.review_count;
  const rating = parseOptionalNumber(ratingValue);
  const reviewCount = parseOptionalNumber(reviewCountValue);

  return {
    id: product.legacy_id || `catalog:${product.slug}`,
    legacyId: product.legacy_id || null,
    catalogId: product.id,
    type: "catalog",
    name: product.name,
    slug: product.slug,
    sku: product.sku,
    description: product.description || "Product details are not available.",
    category: product.category?.name || "Uncategorized",
    department: storefrontData.department || product.category?.name || "All departments",
    gender: Array.isArray(storefrontData.gender) ? storefrontData.gender : [],
    price,
    originalPrice,
    discount:
      price !== null && originalPrice !== null && originalPrice > price
        ? Math.round(((originalPrice - price) / originalPrice) * 100)
        : 0,
    colors,
    sizes,
    variants: activeVariants,
    stock: {
      available:
        price !== null &&
        (activeVariants.length
          ? activeVariants.some((variant) => variant.stock_quantity > 0)
          : !stockIsTracked || product.stock_quantity > 0),
      quantity: stockIsTracked ? product.stock_quantity : null,
    },
    images,
    rating,
    reviewCount,
    features: Array.isArray(storefrontData.features)
      ? storefrontData.features
      : [],
    specifications: {
      ...(storefrontData.specifications &&
      typeof storefrontData.specifications === "object" &&
      !Array.isArray(storefrontData.specifications)
        ? storefrontData.specifications
        : {}),
      ...(product.sku ? { SKU: product.sku } : {}),
    },
    relatedProducts: Array.isArray(storefrontData.related_product_ids)
      ? storefrontData.related_product_ids
      : [],
    tags: Array.isArray(storefrontData.tags) ? storefrontData.tags : [],
    isNewArrival: Boolean(storefrontData.is_new_arrival),
    createdAt: storefrontData.created_at || product.created_at,
    isFeatured: Boolean(product.is_featured),
    featuredPosition: parseOptionalNumber(product.featured_position) ?? 0,
    stockIsTracked,
  };
}

export async function fetchAllCatalogProducts(path = "/products/", signal) {
  const products = [];
  const visited = new Set();
  let next = path;

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      products.push(...page);
      break;
    }
    if (!Array.isArray(page?.results)) {
      throw new Error("The product catalog returned an invalid response.");
    }
    products.push(...page.results);
    next = page.next;
  }

  return products;
}
