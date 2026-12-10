import { parseOptionalNumber } from "../lib/numberFormat.js";

export function getProductSlug(product) {
  return product.slug || product.id;
}

export function getProductImages(product) {
  if (!Array.isArray(product.images)) return [];

  return product.images
    .map((image) => {
      if (typeof image === "string") {
        return { src: image, alt: product.name };
      }

      return {
        src: image?.src ?? image?.url ?? "",
        alt: image?.alt ?? product.name,
      };
    })
    .filter((image) => typeof image.src === "string" && image.src.length > 0);
}

export function getProductImage(product) {
  return getProductImages(product)[0]?.src ?? "";
}

export function isProductAvailable(product) {
  const price = parseOptionalNumber(product.price);
  if (price === null || price < 0) return false;
  if (typeof product.stock === "number") return product.stock > 0;
  if (typeof product.stock === "boolean") return product.stock;
  return product.stock?.available === true;
}
