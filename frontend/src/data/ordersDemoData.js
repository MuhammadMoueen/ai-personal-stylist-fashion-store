import trousersImage from "../assets/Shopping Cart/3.webp";
import jacketImage from "../assets/Shopping Cart/6.webp";
import shirtImage from "../assets/Shopping Cart/9.webp";

export const ordersDemoData = [
  {
    id: "AF128457",
    orderNumber: "AF128457",
    orderDate: "Nov 29, 2026",
    status: "Processing",
    items: [
      {
        productId: "demo-classic-blazer-jacket",
        productName: "Classic Blazer Jacket",
        image: jacketImage,
        color: "Beige",
        size: "M",
        quantity: 1,
        price: 6499,
      },
      {
        productId: "demo-cotton-casual-shirt",
        productName: "Cotton Casual Shirt",
        image: shirtImage,
        color: "White",
        size: "L",
        quantity: 2,
        price: 2999,
      },
      {
        productId: "demo-tailored-trousers",
        productName: "Tailored Trousers",
        image: trousersImage,
        color: "Black",
        size: "M",
        quantity: 1,
        price: 3499,
      },
    ],
    total: 15996,
    itemCount: 4,
    estimatedDelivery: "Dec 02 - Dec 05, 2026",
  },
  {
    id: "AF128122",
    orderNumber: "AF128122",
    orderDate: "Nov 20, 2026",
    status: "Shipped",
    items: [
      {
        productId: "demo-cotton-casual-shirt",
        productName: "Cotton Casual Shirt",
        image: shirtImage,
        color: "White",
        size: "L",
        quantity: 1,
        price: 2999,
      },
      {
        productId: "demo-tailored-trousers",
        productName: "Tailored Trousers",
        image: trousersImage,
        color: "Black",
        size: "M",
        quantity: 1,
        price: 3499,
      },
    ],
    total: 6498,
    itemCount: 2,
    estimatedDelivery: "Nov 30 - Dec 02, 2026",
  },
  {
    id: "AF127901",
    orderNumber: "AF127901",
    orderDate: "Nov 15, 2026",
    status: "Delivered",
    items: [
      {
        productId: "demo-classic-blazer-jacket",
        productName: "Classic Blazer Jacket",
        image: jacketImage,
        color: "Beige",
        size: "M",
        quantity: 1,
        price: 6499,
      },
    ],
    total: 6499,
    itemCount: 1,
    deliveredDate: "Nov 18, 2026",
  },
];
