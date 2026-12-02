import jacketImage from "../assets/Shopping Cart/6.webp";
import shirtImage from "../assets/Shopping Cart/9.webp";
import trousersImage from "../assets/Shopping Cart/3.webp";

export const adminSummaryCards = [
  { label: "Total Orders", value: "1,248", change: "+12.6%", icon: "shopping-bag" },
  { label: "Total Customers", value: "3,842", change: "+18.4%", icon: "users" },
  { label: "Total Products", value: "356", change: "+4.7%", icon: "layers" },
  { label: "Total Revenue", value: "Rs. 2,485,320", change: "+21.9%", icon: "coins" },
];

export const recentOrders = [
  { number: "#AF128457", customer: "Ayesha Khan", amount: "Rs. 15,996", status: "Processing" },
  { number: "#AF128456", customer: "Ali Raza", amount: "Rs. 6,499", status: "Shipped" },
  { number: "#AF128455", customer: "Sana Malik", amount: "Rs. 9,998", status: "Delivered" },
  { number: "#AF128454", customer: "Hammad Ali", amount: "Rs. 3,499", status: "Processing" },
  { number: "#AF128453", customer: "Zoi Ahmed", amount: "Rs. 6,498", status: "Delivered" },
];

export const topSellingProducts = [
  { name: "Classic Blazer Jacket", quantity: "458 sold", price: "Rs. 6,499", image: jacketImage },
  { name: "Cotton Casual Shirt", quantity: "372 sold", price: "Rs. 2,999", image: shirtImage },
  { name: "Tailored Trouser", quantity: "298 sold", price: "Rs. 3,499", image: trousersImage },
];

export const recentActivities = [
  { text: "New order #AF128457 placed by Ayesha Khan", time: "2 minutes ago", icon: "cart" },
  { text: 'Product "Classic Blazer Jacket" updated', time: "15 minutes ago", icon: "box" },
  { text: "New customer registered: Ali Raza", time: "28 minutes ago", icon: "user" },
  { text: "Store settings updated", time: "1 hour ago", icon: "settings" },
];
