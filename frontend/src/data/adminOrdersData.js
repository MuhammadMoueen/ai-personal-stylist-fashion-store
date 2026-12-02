import jacketImage from "../assets/Shopping Cart/6.webp";
import shirtImage from "../assets/Shopping Cart/9.webp";
import trousersImage from "../assets/Shopping Cart/3.webp";
import customerAvatar from "../assets/profile/1.webp";

const templates = [
  {
    id: "AF128457",
    customerName: "Ayesha Khan",
    email: "ayesha@gmail.com",
    date: "2026-11-29",
    time: "10:24 AM",
    items: [
      { name: "Classic Blazer Jacket", quantity: 1, image: jacketImage },
      { name: "Cotton Casual Shirt", quantity: 1, image: shirtImage },
    ],
    amount: 15996,
    payment: "Card",
    status: "Processing",
  },
  {
    id: "AF128456",
    customerName: "Ali Raza",
    email: "ali.raza@gmail.com",
    date: "2026-11-28",
    time: "07:18 PM",
    items: [{ name: "Cotton Casual Shirt", quantity: 1, image: shirtImage }],
    amount: 6499,
    payment: "Easypaisa",
    status: "Shipped",
  },
  {
    id: "AF128455",
    customerName: "Sana Malik",
    email: "sana@gmail.com",
    date: "2026-11-27",
    time: "09:41 AM",
    items: [{ name: "Classic Blazer Jacket", quantity: 1, image: jacketImage }],
    amount: 9998,
    payment: "Card",
    status: "Delivered",
  },
  {
    id: "AF128454",
    customerName: "Hammad Ali",
    email: "hammad@gmail.com",
    date: "2026-11-26",
    time: "05:30 PM",
    items: [
      { name: "Cotton Casual Shirt", quantity: 1, image: shirtImage },
      { name: "Tailored Trouser", quantity: 1, image: trousersImage },
    ],
    amount: 3499,
    payment: "JazzCash",
    status: "Processing",
  },
  {
    id: "AF128453",
    customerName: "Zoi Ahmed",
    email: "zoi@gmail.com",
    date: "2026-11-25",
    time: "03:12 PM",
    items: [{ name: "Classic Blazer Jacket", quantity: 1, image: jacketImage }],
    amount: 6498,
    payment: "Easypaisa",
    status: "Delivered",
  },
  {
    id: "AF128452",
    customerName: "Bilal Khan",
    email: "bilal@gmail.com",
    date: "2026-11-24",
    time: "11:09 AM",
    items: [
      { name: "Classic Blazer Jacket", quantity: 1, image: jacketImage },
      { name: "Tailored Trouser", quantity: 1, image: trousersImage },
    ],
    amount: 8999,
    payment: "Card",
    status: "Cancelled",
  },
];

export const adminOrdersSummary = [
  { label: "Total Orders", value: "1,248", icon: "package" },
  { label: "Processing", value: "184", icon: "clock" },
  { label: "Shipped", value: "312", icon: "truck" },
  { label: "Delivered", value: "726", icon: "check" },
  { label: "Cancelled", value: "26", icon: "cancel" },
];

export const adminOrdersData = Array.from({ length: 1248 }, (_, index) => {
  const template = templates[index % templates.length];
  const sequence = 128457 - index;
  return {
    ...template,
    id: `AF${sequence}`,
    customerAvatar,
  };
});
