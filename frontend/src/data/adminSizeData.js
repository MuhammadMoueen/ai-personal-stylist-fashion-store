import jacketImage from "../assets/Shopping Cart/6.webp";
import shirtImage from "../assets/Shopping Cart/9.webp";
import trousersImage from "../assets/Shopping Cart/3.webp";
import dressImage from "../assets/media/shop/Luxury Festive Dress.webp";
import sneakersImage from "../assets/media/shop/Footwear Category Image.webp";

export const sizeChartCategories = [
  "Men",
  "Women",
  "Kids",
  "Unisex",
  "Footwear",
  "Accessories",
];

export const initialSizeCharts = [
  {
    id: "men-clothing",
    name: "Men – Clothing Size Chart",
    category: "Men",
    gender: "Men",
    unit: "CM",
    updated: "Nov 28, 2026",
    fields: ["Chest", "Waist", "Hip", "Shoulder", "Sleeve", "Length"],
    rows: [
      ["XS", "86 – 91", "71 – 76", "87 – 92", "40", "60", "66"],
      ["S", "92 – 97", "77 – 82", "93 – 98", "42", "61", "68"],
      ["M", "98 – 103", "83 – 88", "99 – 104", "44", "62", "70"],
      ["L", "104 – 109", "89 – 94", "105 – 110", "46", "63", "72"],
      ["XL", "110 – 115", "95 – 100", "111 – 116", "48", "64", "74"],
      ["XXL", "116 – 121", "101 – 106", "117 – 122", "50", "65", "76"],
    ],
  },
  {
    id: "women-clothing",
    name: "Women – Clothing Size Chart",
    category: "Women",
    gender: "Women",
    unit: "CM",
    updated: "Nov 26, 2026",
    fields: ["Bust", "Waist", "Hip", "Length"],
    rows: [
      ["XS", "78 – 82", "60 – 64", "86 – 90", "62"],
      ["S", "83 – 87", "65 – 69", "91 – 95", "64"],
      ["M", "88 – 93", "70 – 75", "96 – 101", "66"],
      ["L", "94 – 99", "76 – 81", "102 – 107", "68"],
      ["XL", "100 – 105", "82 – 87", "108 – 113", "70"],
    ],
  },
  {
    id: "kids-clothing",
    name: "Kids – Clothing Size Chart",
    category: "Kids",
    gender: "Kids",
    unit: "CM",
    updated: "Nov 22, 2026",
    fields: ["Chest", "Waist", "Hip", "Height"],
    rows: [
      ["4Y", "56", "52", "58", "104"],
      ["6Y", "60", "54", "62", "116"],
      ["8Y", "64", "56", "66", "128"],
      ["10Y", "68", "58", "70", "140"],
    ],
  },
  {
    id: "unisex-clothing",
    name: "Unisex – Casual Clothing",
    category: "Unisex",
    gender: "Unisex",
    unit: "CM",
    updated: "Nov 21, 2026",
    fields: ["Chest", "Waist", "Length"],
    rows: [
      ["S", "92 – 97", "77 – 82", "68"],
      ["M", "98 – 103", "83 – 88", "70"],
      ["L", "104 – 109", "89 – 94", "72"],
      ["XL", "110 – 115", "95 – 100", "74"],
    ],
  },
  {
    id: "footwear-chart",
    name: "Footwear – International Sizes",
    category: "Footwear",
    gender: "Unisex",
    unit: "CM",
    updated: "Nov 20, 2026",
    fields: ["Foot Length", "Width"],
    rows: [
      ["39", "24.5", "Standard"],
      ["40", "25.0", "Standard"],
      ["41", "26.0", "Standard"],
      ["42", "26.5", "Wide"],
      ["43", "27.5", "Wide"],
    ],
  },
  {
    id: "accessories-chart",
    name: "Accessories – Belt & Hat Guide",
    category: "Accessories",
    gender: "Unisex",
    unit: "CM",
    updated: "Nov 18, 2026",
    fields: ["Waist", "Head Circumference"],
    rows: [
      ["S", "75 – 80", "54 – 56"],
      ["M", "81 – 86", "57 – 59"],
      ["L", "87 – 92", "60 – 62"],
    ],
  },
];

export const initialMeasurementRules = [
  {
    id: "rule-chest",
    name: "Chest",
    instruction: "Measure around the fullest part of the chest, keeping the tape level.",
    unit: "CM",
    enabled: true,
  },
  {
    id: "rule-waist",
    name: "Waist",
    instruction: "Measure around the natural waistline without pulling the tape tight.",
    unit: "CM",
    enabled: true,
  },
  {
    id: "rule-hip",
    name: "Hip",
    instruction: "Measure around the fullest part of the hips with feet together.",
    unit: "CM",
    enabled: true,
  },
  {
    id: "rule-foot",
    name: "Foot Length",
    instruction: "Measure from the heel to the longest toe while standing.",
    unit: "CM",
    enabled: true,
  },
];

export const initialProductMappings = [
  {
    id: "mapping-jacket",
    productId: "classic-blazer-jacket",
    productName: "Classic Blazer Jacket",
    sku: "AF-BLZ-001",
    category: "Men",
    image: jacketImage,
    chartId: "men-clothing",
  },
  {
    id: "mapping-shirt",
    productId: "cotton-casual-shirt",
    productName: "Cotton Casual Shirt",
    sku: "AF-SHT-002",
    category: "Men",
    image: shirtImage,
    chartId: "men-clothing",
  },
  {
    id: "mapping-trousers",
    productId: "tailored-trousers",
    productName: "Tailored Trouser",
    sku: "AF-TRS-003",
    category: "Men",
    image: trousersImage,
    chartId: "men-clothing",
  },
  {
    id: "mapping-dress",
    productId: "elegant-maxi-dress",
    productName: "Elegant Maxi Dress",
    sku: "AF-DRS-004",
    category: "Women",
    image: dressImage,
    chartId: "women-clothing",
  },
  {
    id: "mapping-sneakers",
    productId: "sport-sneakers",
    productName: "Sport Sneakers",
    sku: "AF-SNK-006",
    category: "Footwear",
    image: sneakersImage,
    chartId: "footwear-chart",
  },
];

export const recommendationLogs = [
  {
    id: "log-1",
    customer: "Ayesha Khan",
    product: "Classic Blazer Jacket",
    size: "M",
    date: "Nov 29, 2026",
    status: "Recommended",
  },
  {
    id: "log-2",
    customer: "Ali Raza",
    product: "Cotton Casual Shirt",
    size: "L",
    date: "Nov 28, 2026",
    status: "Recommended",
  },
  {
    id: "log-3",
    customer: "Sana Malik",
    product: "Elegant Maxi Dress",
    size: "S",
    date: "Nov 27, 2026",
    status: "Manual Review",
  },
  {
    id: "log-4",
    customer: "Hammad Ali",
    product: "Sport Sneakers",
    size: "42",
    date: "Nov 26, 2026",
    status: "Recommended",
  },
];
