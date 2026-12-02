import customerAvatar from "../assets/profile/1.webp";

export const adminCustomerSummary = [
  { label: "Total Customers", value: "3,842", change: "+18.4%", icon: "users" },
  { label: "New Customers", value: "286", change: "+12.6%", icon: "user-plus" },
  { label: "Active Customers", value: "3,210", icon: "cart" },
  { label: "Inactive Customers", value: "346", icon: "inactive" },
];

const featuredCustomers = [
  ["Ayesha Khan", "ayesha@gmail.com", "+92 321 4776717", 12, 42560, "Active", "2026-11-10"],
  ["Ali Raza", "ali.raza@gmail.com", "+92 300 1234567", 8, 24990, "Active", "2026-11-08"],
  ["Sana Malik", "sana@gmail.com", "+92 333 7654321", 15, 58420, "Active", "2026-11-06"],
  ["Hammad Ali", "hammad@gmail.com", "+92 345 9988776", 5, 13495, "Inactive", "2026-11-04"],
  ["Zoii Ahmed", "zoii@gmail.com", "+92 326 5566778", 9, 29980, "Active", "2026-11-02"],
  ["Bilal Khan", "bilal@gmail.com", "+92 301 1122334", 7, 21499, "Active", "2026-10-30"],
  ["Maya Fatima", "maya@gmail.com", "+92 322 4455667", 3, 8970, "Inactive", "2026-10-28"],
  ["Hamza Sheikh", "hamza@gmail.com", "+92 334 6677889", 11, 37250, "Active", "2026-10-26"],
];

export const adminCustomersData = Array.from({ length: 3842 }, (_, index) => {
  const template = featuredCustomers[index % featuredCustomers.length];
  const [name, email, phone, orders, totalSpent, status, joinedDate] = template;
  return {
    id: `customer-${index + 1}`,
    name: index < featuredCustomers.length ? name : `${name} ${index - featuredCustomers.length + 1}`,
    email: index < featuredCustomers.length ? email : `customer${index + 1}@gmail.com`,
    phone,
    orders,
    totalSpent,
    status,
    joinedDate,
    avatar: customerAvatar,
  };
});
