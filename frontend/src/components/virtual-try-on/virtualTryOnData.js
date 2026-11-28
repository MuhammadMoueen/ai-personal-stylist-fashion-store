import heroModel from "../../assets/Model/Virtual Try - on/Hero Section/1.png";
import greenModel from "../../assets/Model/Virtual Try - on/Hero Section/2.png";
import floralModel from "../../assets/Model/Virtual Try - on/Hero Section/3.png";
import blackModel from "../../assets/Model/Virtual Try - on/Hero Section/4.png";
import heroBackground from "../../assets/Model/Virtual Try - on/Hero Section/Hero.png";
import camelBlazer from "../../assets/Model/Virtual Try - on/image component/1.png";
import oliveShirt from "../../assets/Model/Virtual Try - on/image component/2.png";
import floralKurta from "../../assets/Model/Virtual Try - on/image component/3.png";
import blackBlazer from "../../assets/Model/Virtual Try - on/image component/4.png";
import creamHoodie from "../../assets/Model/Virtual Try - on/image component/5.png";
import camelJacket from "../../assets/Model/Virtual Try - on/image component/6.png";
import oliveHoodie from "../../assets/Model/Virtual Try - on/image component/7.png";
import blackShirt from "../../assets/Model/Virtual Try - on/image component/8.png";
import ivorySweater from "../../assets/Model/Virtual Try - on/image component/9.png";

export const virtualTryOnHeroBackground = heroBackground;

export const modelPreviews = [
  {
    src: heroModel,
    alt: "Model wearing a camel blazer",
    label: "Camel blazer",
  },
  {
    src: greenModel,
    alt: "Model wearing an olive blouse",
    label: "Olive blouse",
  },
  {
    src: floralModel,
    alt: "Model wearing a floral embroidered kurta",
    label: "Floral kurta",
  },
  {
    src: blackModel,
    alt: "Model wearing a black blazer",
    label: "Black blazer",
  },
];

export const virtualTryOnOutfits = [
  {
    id: 1,
    name: "Camel Blazer",
    categoryLabels: ["Outfits", "Formal"],
    previewIndex: 0,
    hasEmbeddedSelectionMark: true,
    image: camelBlazer,
  },
  {
    id: 2,
    name: "Olive Satin Shirt",
    categoryLabels: ["Tops", "Casual"],
    previewIndex: 1,
    image: oliveShirt,
  },
  {
    id: 3,
    name: "Embroidered Floral Kurta",
    categoryLabels: ["Outfits", "Casual"],
    previewIndex: 2,
    image: floralKurta,
  },
  {
    id: 4,
    name: "Black Tailored Blazer",
    categoryLabels: ["Outfits", "Formal"],
    previewIndex: 3,
    image: blackBlazer,
  },
  {
    id: 5,
    name: "Cream Hoodie",
    categoryLabels: ["Tops", "Casual"],
    previewIndex: 0,
    image: creamHoodie,
  },
  {
    id: 6,
    name: "Camel Utility Jacket",
    categoryLabels: ["Outfits", "Casual"],
    previewIndex: 0,
    image: camelJacket,
  },
  {
    id: 7,
    name: "Olive Hoodie",
    categoryLabels: ["Tops", "Casual"],
    previewIndex: 1,
    image: oliveHoodie,
  },
  {
    id: 8,
    name: "Black Button-Down Shirt",
    categoryLabels: ["Tops", "Formal"],
    previewIndex: 3,
    image: blackShirt,
  },
  {
    id: 9,
    name: "Ivory Knit Sweater",
    categoryLabels: ["Tops", "Casual"],
    previewIndex: 0,
    image: ivorySweater,
  },
];

export const outfitCategories = [
  "All",
  "Tops",
  "Outfits",
  "Formal",
  "Casual",
];
