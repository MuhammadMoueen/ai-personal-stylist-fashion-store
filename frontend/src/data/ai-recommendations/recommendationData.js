import casualItem1 from "../../assets/Model/AI-Recommendations/Casual Urban/1.webp";
import casualItem2 from "../../assets/Model/AI-Recommendations/Casual Urban/2.webp";
import casualItem3 from "../../assets/Model/AI-Recommendations/Casual Urban/3.webp";
import casualItem4 from "../../assets/Model/AI-Recommendations/Casual Urban/4.webp";
import casualMain from "../../assets/Model/AI-Recommendations/Casual Urban/Casual Urban Look.webp";
import formalItem1 from "../../assets/Model/AI-Recommendations/Business look data/1.webp";
import formalItem2 from "../../assets/Model/AI-Recommendations/Business look data/2.webp";
import formalItem3 from "../../assets/Model/AI-Recommendations/Business look data/3.webp";
import formalItem4 from "../../assets/Model/AI-Recommendations/Business look data/4.webp";
import formalMain from "../../assets/Model/AI-Recommendations/Business look data/Formal Business Look.webp";
import smartItem1 from "../../assets/Model/AI-Recommendations/Smart look data/1.webp";
import smartItem2 from "../../assets/Model/AI-Recommendations/Smart look data/2.webp";
import smartItem3 from "../../assets/Model/AI-Recommendations/Smart look data/3.webp";
import smartItem4 from "../../assets/Model/AI-Recommendations/Smart look data/4.webp";
import smartMain from "../../assets/Model/AI-Recommendations/Smart look data/Smart Casual Look.webp";
import weekendItem1 from "../../assets/Model/AI-Recommendations/weekend look/1.webp";
import weekendItem2 from "../../assets/Model/AI-Recommendations/weekend look/2.webp";
import weekendItem3 from "../../assets/Model/AI-Recommendations/weekend look/3.webp";
import weekendItem4 from "../../assets/Model/AI-Recommendations/weekend look/4.webp";
import weekendMain from "../../assets/Model/AI-Recommendations/weekend look/Weekend Comfort Look.webp";

export const recommendationOutfits = [
  {
    id: "ai-outfit-casual-urban",
    name: "Casual Urban Look",
    description: "A modern and comfortable look perfect for daily wear.",
    price: 7999,
    mainImage: casualMain,
    categories: ["Casual", "Streetwear", "Travel"],
    occasions: ["Casual", "Travel"],
    styles: ["Modern", "Streetwear"],
    seasons: ["Winter", "Spring", "Autumn"],
    colors: ["Brown", "Black", "White"],
    isAiPick: true,
    items: [
      { src: casualItem1, alt: "Brown casual jacket" },
      { src: casualItem2, alt: "Black turtleneck top" },
      { src: casualItem3, alt: "Dark tailored trousers" },
      { src: casualItem4, alt: "White casual sneakers" },
    ],
  },
  {
    id: "ai-outfit-smart-casual",
    name: "Smart Casual Look",
    description: "A stylish and versatile outfit for meetings or casual outings.",
    price: 11499,
    mainImage: smartMain,
    categories: ["Casual", "Office"],
    occasions: ["Casual", "Office"],
    styles: ["Modern", "Classic"],
    seasons: ["Winter", "Spring", "Autumn"],
    colors: ["Beige", "Brown"],
    items: [
      { src: smartItem1, alt: "Beige smart-casual jacket" },
      { src: smartItem2, alt: "Cream knit top" },
      { src: smartItem3, alt: "Brown tailored trousers" },
      { src: smartItem4, alt: "Light casual sneakers" },
    ],
  },
  {
    id: "ai-outfit-formal-business",
    name: "Formal Business Look",
    description: "A clean and confident look for office or formal events.",
    price: 14999,
    mainImage: formalMain,
    categories: ["Formal", "Office", "Party"],
    occasions: ["Office", "Formal", "Party"],
    styles: ["Classic", "Modern"],
    seasons: ["Winter", "Spring", "Autumn"],
    colors: ["Black", "Brown"],
    items: [
      { src: formalItem1, alt: "Black business blazer" },
      { src: formalItem2, alt: "Black formal shirt" },
      { src: formalItem3, alt: "Black formal trousers" },
      { src: formalItem4, alt: "Black leather shoes" },
    ],
  },
  {
    id: "ai-outfit-weekend-comfort",
    name: "Weekend Comfort Look",
    description: "A relaxed and trendy outfit for weekends and travel.",
    price: 6999,
    mainImage: weekendMain,
    categories: ["Casual", "Streetwear", "Travel"],
    occasions: ["Casual", "Travel"],
    styles: ["Relaxed", "Streetwear"],
    seasons: ["Winter", "Spring", "Summer", "Autumn"],
    colors: ["Olive", "Black", "White"],
    items: [
      { src: weekendItem1, alt: "Olive weekend hoodie" },
      { src: weekendItem2, alt: "Dark casual top" },
      { src: weekendItem3, alt: "Comfortable casual trousers" },
      { src: weekendItem4, alt: "Weekend accessories" },
    ],
  },
];
