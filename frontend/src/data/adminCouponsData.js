import winterSaleImage from "../assets/Admin/Coupons/1.webp";
import newArrivalsImage from "../assets/Admin/Coupons/2.webp";
import freeShippingImage from "../assets/Admin/Coupons/3.webp";

export const couponSummaryCards = [
  { label: "Total Coupons", value: "32", change: "+14.3%", icon: "coupon" },
  { label: "Active Coupons", value: "26", change: "+18.2%", icon: "percent" },
  { label: "Active Offers", value: "8", change: "+12.5%", icon: "gift" },
  { label: "Total Redemptions", value: "4,862", change: "+22.9%", icon: "hand" },
  { label: "Total Discount Given", value: "Rs. 3,28,450", icon: "coins" },
];

export const staticCoupons = [
  {
    code: "WELCOME10",
    title: "Welcome Discount",
    description: "10% off on your first order",
    discount: "10% OFF",
    minOrder: "Rs. 2,000",
    usage: "1,248 / 5,000",
    validity: "Nov 1 – Dec 31, 2026",
    status: "Active",
  },
  {
    code: "SAVE20",
    title: "Save 20%",
    description: "Get 20% off on orders above Rs. 5,000",
    discount: "20% OFF",
    minOrder: "Rs. 5,000",
    usage: "842 / 3,000",
    validity: "Nov 1 – Nov 30, 2026",
    status: "Active",
  },
  {
    code: "FASHION15",
    title: "Fashion Special",
    description: "Flat 15% off on fashion items",
    discount: "15% OFF",
    minOrder: "Rs. 3,000",
    usage: "1,126 / 4,000",
    validity: "Nov 10 – Dec 10, 2026",
    status: "Active",
  },
  {
    code: "WINTER25",
    title: "Winter Sale",
    description: "Get 25% off on winter collection",
    discount: "25% OFF",
    minOrder: "Rs. 4,000",
    usage: "396 / 2,000",
    validity: "Nov 15 – Dec 15, 2026",
    status: "Active",
  },
  {
    code: "FREESHIP",
    title: "Free Shipping",
    description: "Free delivery on orders above Rs. 3,000",
    discount: "Free Ship",
    minOrder: "Rs. 3,000",
    usage: "1,250 / 5,000",
    validity: "Nov 1 – Dec 31, 2026",
    status: "Active",
  },
  {
    code: "FLASH30",
    title: "Flash Sale",
    description: "Limited-time 30% off on selected items",
    discount: "30% OFF",
    minOrder: "Rs. 6,000",
    usage: "0 / 1,000",
    validity: "Nov 29 – Nov 30, 2026",
    status: "Scheduled",
  },
];

export const activeOfferBanners = [
  {
    title: "Winter Sale",
    image: winterSaleImage,
  },
  {
    title: "New Arrivals",
    image: newArrivalsImage,
  },
  {
    title: "Free Shipping",
    image: freeShippingImage,
  },
];
