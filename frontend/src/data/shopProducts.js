import basicHoodie from "../assets/media/shop/Basic Hoodie.webp";
import embroideredKurta from "../assets/media/shop/Embroidered Kurta.webp";
import footwearImage from "../assets/media/shop/Footwear Category Image.webp";
import festiveDress from "../assets/media/shop/Luxury Festive Dress.webp";
import leatherWatch from "../assets/media/shop/Minimal Leather Watch.webp";
import leatherBelt from "../assets/media/shop/Premium Leather Belt.webp";
import poloShirt from "../assets/media/shop/Premium Polo Shirt.webp";
import jacketFront from "../assets/media/shop/products/classic-suede-jacket/Pose1.webp";
import jacketSide from "../assets/media/shop/products/classic-suede-jacket/Pose2.webp";
import jacketBack from "../assets/media/shop/products/classic-suede-jacket/Pose3.webp";
import jacketTexture from "../assets/media/shop/products/classic-suede-jacket/Pose4.webp";

const jacketGallery = [
  { src: jacketFront, alt: "Front view of the Classic Suede Jacket" },
  { src: jacketSide, alt: "Side view of the Classic Suede Jacket" },
  { src: jacketBack, alt: "Back view of the Classic Suede Jacket" },
  { src: jacketTexture, alt: "Close-up of the jacket's suede texture" },
];

const productRecords = [
  {
    id: "cotton-jacket",
    slug: "classic-suede-jacket",
    name: "Classic Suede Jacket",
    category: "Jackets",
    department: "Outerwear",
    gender: ["Men"],
    price: 7999,
    originalPrice: 9999,
    rating: 4.8,
    reviewCount: 128,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Brown", "Black", "Beige", "Olive", "Navy"],
    images: jacketGallery,
    tags: ["casual", "smart-casual"],
    description:
      "A premium suede jacket with a modern fit, perfect for casual and smart looks. Soft, stylish, and comfortable.",
    features: [
      "Premium suede material",
      "Soft and comfortable lining",
      "Modern regular fit",
      "Ideal for casual and smart wear",
    ],
    specifications: {
      Material: "Suede",
      Fit: "Modern regular fit",
      Closure: "Front zip",
      Care: "Follow the garment care label",
    },
    relatedProducts: [
      "basic-hoodie",
      "premium-polo-shirt",
      "classic-white-sneakers",
      "premium-leather-belt",
    ],
    isNewArrival: true,
    stock: { available: true, quantity: null },
    createdAt: "2026-11-20",
  },
  {
    id: "embroidered-kurta",
    name: "Embroidered Kurta",
    category: "Ethnic Wear",
    department: "Ethnic",
    gender: ["Women"],
    price: 4499,
    originalPrice: 6999,
    rating: 4.9,
    reviewCount: 89,
    sizes: ["M", "L", "XL", "XXL"],
    colors: ["Beige", "Burgundy", "Cream"],
    images: [{ src: embroideredKurta, alt: "Embroidered Kurta" }],
    tags: ["ethnic", "festive"],
    description:
      "An embroidered kurta with a refined finish, designed for festive occasions and everyday elegance.",
    isNewArrival: false,
    stock: { available: true, quantity: null },
    createdAt: "2026-09-10",
  },
  {
    id: "premium-polo-shirt",
    name: "Premium Polo Shirt",
    category: "Shirts",
    department: "Tops",
    gender: ["Men"],
    price: 2999,
    originalPrice: 3999,
    rating: 4.7,
    reviewCount: 72,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Black", "Navy", "Grey"],
    images: [{ src: poloShirt, alt: "Premium Polo Shirt" }],
    tags: ["casual", "smart-casual"],
    description:
      "A versatile polo shirt with a clean silhouette for comfortable everyday styling.",
    isNewArrival: true,
    stock: { available: true, quantity: null },
    createdAt: "2026-11-14",
  },
  {
    id: "luxury-festive-dress",
    name: "Luxury Festive Dress",
    category: "Dresses",
    department: "Ethnic",
    gender: ["Women"],
    price: 8999,
    originalPrice: 11999,
    rating: 4.9,
    reviewCount: 110,
    sizes: ["XS", "S", "M", "L"],
    colors: ["Burgundy", "Red", "Beige"],
    images: [{ src: festiveDress, alt: "Luxury Festive Dress" }],
    tags: ["formal", "festive"],
    description:
      "A statement festive dress with an elegant look for celebrations and special occasions.",
    isNewArrival: false,
    stock: { available: true, quantity: null },
    createdAt: "2026-10-01",
  },
  {
    id: "basic-hoodie",
    name: "Basic Hoodie",
    category: "Hoodies",
    department: "Tops",
    gender: ["Men"],
    price: 3999,
    originalPrice: 5499,
    rating: 4.8,
    reviewCount: 89,
    sizes: ["S", "M", "L", "XL"],
    colors: ["Beige", "Olive", "Grey"],
    images: [{ src: basicHoodie, alt: "Basic Hoodie" }],
    tags: ["casual", "loungewear"],
    description:
      "A relaxed hoodie that brings an easy, comfortable layer to casual outfits.",
    isNewArrival: true,
    stock: { available: true, quantity: null },
    createdAt: "2026-10-25",
  },
  {
    id: "classic-white-sneakers",
    name: "Classic White Sneakers",
    category: "Footwear",
    department: "Footwear",
    gender: ["Unisex"],
    price: 5499,
    originalPrice: 6999,
    rating: 4.7,
    reviewCount: 64,
    sizes: [],
    colors: ["White", "Beige"],
    images: [{ src: footwearImage, alt: "Classic White Sneakers" }],
    tags: ["casual"],
    description:
      "Classic white sneakers designed to pair effortlessly with everyday looks.",
    isNewArrival: true,
    stock: { available: true, quantity: null },
    createdAt: "2026-11-22",
  },
  {
    id: "minimal-leather-watch",
    name: "Minimal Leather Watch",
    category: "Accessories",
    department: "Accessories",
    gender: ["Unisex"],
    price: 4999,
    originalPrice: 6999,
    rating: 4.8,
    reviewCount: 67,
    sizes: [],
    colors: ["Brown", "Black", "Gold"],
    images: [{ src: leatherWatch, alt: "Minimal Leather Watch" }],
    tags: ["casual", "formal"],
    description:
      "A minimal leather watch with a timeless design for everyday wear.",
    isNewArrival: false,
    stock: { available: true, quantity: null },
    createdAt: "2026-05-01",
  },
  {
    id: "premium-leather-belt",
    name: "Premium Leather Belt",
    category: "Accessories",
    department: "Accessories",
    gender: ["Men"],
    price: 1999,
    originalPrice: 2999,
    rating: 4.8,
    reviewCount: 45,
    sizes: ["S", "M", "L", "XL", "XXL"],
    colors: ["Brown", "Black", "Tan"],
    images: [{ src: leatherBelt, alt: "Premium Leather Belt" }],
    tags: ["casual", "formal"],
    description:
      "A classic leather belt with a versatile finish for smart and casual outfits.",
    isNewArrival: false,
    stock: { available: true, quantity: null },
    createdAt: "2026-07-12",
  },
];

export const shopProducts = productRecords.map((product) => ({
  ...product,
  slug: product.slug ?? product.id,
  images: product.images ?? [],
  tags: product.tags ?? [],
  stock: product.stock ?? { available: false, quantity: null },
  discount:
    product.discount ??
    (product.originalPrice > product.price
      ? Math.round((1 - product.price / product.originalPrice) * 100)
      : 0),
  reviewCount: product.reviewCount ?? 0,
  specifications: product.specifications ?? {},
  relatedProducts:
    product.relatedProducts ??
    productRecords
      .filter((related) => related.id !== product.id)
      .slice(0, 4)
      .map((related) => related.id),
}));

export const featuredProductIds = [
  "cotton-jacket",
  "embroidered-kurta",
  "premium-polo-shirt",
  "luxury-festive-dress",
  "basic-hoodie",
  "classic-white-sneakers",
];

export function getProductBySlug(slug) {
  return shopProducts.find(
    (product) => product.slug === slug || product.id === slug,
  );
}

export function getProductSlug(product) {
  return product.slug;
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
    .filter((image) => typeof image?.src === "string" && image.src.length > 0);
}

export function getProductImage(product) {
  return getProductImages(product)[0]?.src ?? "";
}

export function getRelatedProducts(product, limit = 4) {
  const related = product.relatedProducts
    .map((id) => shopProducts.find((candidate) => candidate.id === id))
    .filter((candidate) => candidate && candidate.id !== product.id);

  const candidates = [
    ...related,
    ...shopProducts.filter((candidate) => candidate.id !== product.id),
  ];

  return [...new Map(candidates.map((item) => [item.id, item])).values()].slice(
    0,
    limit,
  );
}

export function isProductAvailable(product) {
  if (typeof product.stock === "number") return product.stock > 0;
  if (typeof product.stock === "boolean") return product.stock;
  return product.stock?.available === true;
}

export const categoryFilters = [
  "T-Shirts",
  "Shirts",
  "Trousers",
  "Jackets",
  "Ethnic Wear",
];

export const extraCategoryFilters = [
  "Dresses",
  "Hoodies",
  "Footwear",
  "Accessories",
];

export const sizeOptions = ["XS", "S", "M", "L", "XL", "XXL"];

const colorClassNames = {
  Black: "bg-[#211c19]",
  White: "border border-[#d8caba] bg-white",
  Beige: "bg-[#d6bb93]",
  Brown: "bg-[#81512f]",
  Olive: "bg-[#68734b]",
  Navy: "bg-[#273c5b]",
  Burgundy: "bg-[#762d41]",
  Cream: "bg-[#f3e5ce]",
  Grey: "bg-[#8b8985]",
  Red: "bg-[#a6332b]",
  Tan: "bg-[#bf8a54]",
  Gold: "bg-[#c79a39]",
};

const colorOrder = [
  "Black",
  "White",
  "Beige",
  "Brown",
  "Olive",
  "Navy",
  "Burgundy",
  "Cream",
  "Grey",
  "Red",
  "Tan",
  "Gold",
];

export const colorOptions = colorOrder
  .filter((name) => shopProducts.some((product) => product.colors.includes(name)))
  .map((name) => ({ name, className: colorClassNames[name] }));

