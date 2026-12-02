export const ADMIN_SETTINGS_STORAGE_KEY = "ai-fashion-admin-settings-v1";

export const defaultAdminSettings = {
  general: {
    storeName: "AI Fashion",
    storeEmail: "support@aifashion.com",
    contactNumber: "+92 321 4776717",
    language: "English",
    currency: "PKR (Rs.)",
    timeZone: "(PKT) Asia/Karachi",
    description:
      "AI Personal Stylist & Smart Fashion Store – Discover, try, and shop your perfect style with the power of AI.",
    itemsPerPage: "10",
    dateFormat: "Nov 29, 2026",
    sessionTimeout: "12 Hours",
    maintenance: false,
    registrations: true,
    outOfStock: true,
    aiStylist: true,
    logoPreview: null,
    faviconPreview: null,
  },
  store: {
    name: "AI Fashion",
    email: "support@aifashion.com",
    phone: "+92 321 4776717",
    currency: "PKR (Rs.)",
    timeZone: "(PKT) Asia/Karachi",
    address: "Plot 14, Fashion Avenue",
    country: "Pakistan",
    city: "Lahore",
    postalCode: "54000",
    status: "Active",
    allowAccounts: true,
    guestCheckout: true,
    defaultOrderStatus: "Processing",
    productsPerRow: "3",
    showProductStock: true,
    checkout: {
      requirePhone: true,
      billingAddress: false,
      shippingAddress: true,
      confirmationEmail: true,
      termsAcknowledgement: true,
    },
    policies: {
      refund:
        "Items may be returned within 14 days of delivery in their original condition.",
      privacy:
        "Customer information is used to fulfill orders and improve the shopping experience.",
      terms:
        "By placing an order, customers agree to the store's terms and conditions.",
      shipping:
        "Orders are processed within 1–2 business days. Delivery times vary by location.",
    },
  },
  payments: {
    defaultMethod: "cod",
    currencyDisplay: "Store currency",
    confirmationRequired: true,
    instructions:
      "Cash on Delivery is collected when the order is delivered.",
    methods: [
      {
        id: "cod",
        name: "Cash on Delivery",
        description: "Collect payment when the order is delivered.",
        enabled: true,
        instructions: "Please have the exact amount ready at delivery.",
      },
      {
        id: "easypaisa",
        name: "EasyPaisa",
        description: "Mobile wallet payments through EasyPaisa.",
        enabled: false,
        accountLabel: "",
      },
      {
        id: "jazzcash",
        name: "JazzCash",
        description: "Mobile wallet payments through JazzCash.",
        enabled: false,
        accountLabel: "",
      },
      {
        id: "bank",
        name: "Bank Transfer",
        description: "Manual bank transfer instructions for customers.",
        enabled: false,
        instructions: "",
      },
    ],
  },
  shipping: {
    zones: [
      { id: "zone-punjab", name: "Punjab", locations: ["Punjab"] },
      {
        id: "zone-national",
        name: "Rest of Pakistan",
        locations: ["Sindh", "Khyber Pakhtunkhwa", "Balochistan"],
      },
    ],
    methods: [
      {
        id: "standard",
        name: "Standard Shipping",
        description: "Reliable delivery for everyday orders.",
        enabled: true,
        delivery: "3–5 business days",
        cost: "250",
        threshold: "5000",
        minimum: "0",
      },
      {
        id: "express",
        name: "Express Shipping",
        description: "Priority delivery for eligible locations.",
        enabled: true,
        delivery: "1–2 business days",
        cost: "500",
        threshold: "0",
        minimum: "0",
      },
      {
        id: "free",
        name: "Free Shipping",
        description: "Free delivery above the configured order threshold.",
        enabled: true,
        delivery: "3–5 business days",
        cost: "0",
        threshold: "5000",
        minimum: "5000",
      },
      {
        id: "pickup",
        name: "Local Pickup",
        description: "Customer pickup from the store.",
        enabled: false,
        delivery: "Ready in 1 business day",
        cost: "0",
        threshold: "0",
        minimum: "0",
      },
    ],
    packages: [
      {
        id: "package-small",
        name: "Small Parcel",
        length: "20",
        width: "15",
        height: "8",
        weight: "0.5",
      },
      {
        id: "package-standard",
        name: "Standard Parcel",
        length: "35",
        width: "25",
        height: "12",
        weight: "1",
      },
    ],
    defaultPackage: "package-standard",
    origin: "Lahore, Pakistan",
    processingTime: "1–2 business days",
    deliveryInstructions: "Handle fashion items with care.",
    shippingNotifications: true,
  },
  integrations: {
    aiEnabled: true,
    outfitRecommendations: true,
    virtualTryOn: true,
    sizeRecommendations: true,
    preference: "Balanced",
    recommendationCount: "3",
    integrations: [
      { id: "ai-service", name: "AI Stylist Service", enabled: false },
      { id: "email", name: "Email Delivery", enabled: false },
      { id: "analytics", name: "Store Analytics", enabled: false },
      { id: "payments", name: "Payment Providers", enabled: false },
    ],
  },
  users: [
    {
      id: "admin-1",
      name: "Admin User",
      email: "admin@example.com",
      role: "Super Admin",
      status: "Active",
      lastActive: "Current session",
    },
    {
      id: "manager-1",
      name: "Store Manager",
      email: "manager@example.com",
      role: "Manager",
      status: "Active",
      lastActive: "Today",
    },
    {
      id: "staff-1",
      name: "Content Staff",
      email: "staff@example.com",
      role: "Staff",
      status: "Inactive",
      lastActive: "Nov 28, 2026",
    },
  ],
  permissions: {
    "Super Admin": [
      "Dashboard",
      "Products",
      "Orders",
      "Customers",
      "Inventory",
      "Analytics",
      "Coupons",
      "Content",
      "Settings",
    ],
    Admin: [
      "Dashboard",
      "Products",
      "Orders",
      "Customers",
      "Inventory",
      "Analytics",
      "Coupons",
      "Content",
    ],
    Manager: ["Dashboard", "Products", "Orders", "Customers", "Inventory"],
    Staff: ["Dashboard", "Orders", "Customers"],
  },
  notifications: {
    channels: { email: true, inApp: true },
    admin: [
      {
        id: "new-order",
        label: "New order",
        enabled: true,
        channel: "inApp",
        subject: "New order {{order_number}}",
        body: "A new order {{order_number}} was placed at {{store_name}}.",
      },
      {
        id: "cancellation",
        label: "Order cancellation",
        enabled: true,
        channel: "inApp",
        subject: "Order {{order_number}} cancelled",
        body: "Order {{order_number}} has been cancelled.",
      },
      {
        id: "low-stock",
        label: "Low stock",
        enabled: true,
        channel: "email",
        subject: "Low stock alert",
        body: "{{product_name}} is running low on stock.",
      },
      {
        id: "new-customer",
        label: "New customer registration",
        enabled: false,
        channel: "email",
        subject: "New customer at {{store_name}}",
        body: "{{customer_name}} created an account.",
      },
      {
        id: "review",
        label: "Customer review",
        enabled: true,
        channel: "inApp",
        subject: "New customer review",
        body: "A new review is ready to be moderated.",
      },
      {
        id: "ai-error",
        label: "AI service error",
        enabled: true,
        channel: "email",
        subject: "AI service status",
        body: "The AI service reported an issue and may need attention.",
      },
    ],
    customer: [
      {
        id: "order-confirmation",
        label: "Order confirmation",
        enabled: true,
        channel: "email",
        subject: "We received order {{order_number}}",
        body: "Hi {{customer_name}}, your order {{order_number}} is confirmed.",
      },
      {
        id: "order-shipped",
        label: "Order shipped",
        enabled: true,
        channel: "email",
        subject: "Your order is on its way",
        body: "Order {{order_number}} has shipped from {{store_name}}.",
      },
      {
        id: "order-delivered",
        label: "Order delivered",
        enabled: true,
        channel: "email",
        subject: "Your order has arrived",
        body: "Hi {{customer_name}}, order {{order_number}} was delivered.",
      },
      {
        id: "password-reset",
        label: "Password reset",
        enabled: true,
        channel: "email",
        subject: "Password reset request",
        body: "A password reset was requested for your account.",
      },
      {
        id: "promotion",
        label: "Promotional emails",
        enabled: false,
        channel: "email",
        subject: "Style updates from {{store_name}}",
        body: "Discover new arrivals and offers at {{store_name}}.",
      },
    ],
  },
  security: {
    sessionTimeout: "12 Hours",
    rememberMe: false,
    automaticLogout: true,
    loginNotifications: true,
    passwordChangeNotifications: true,
  },
};

export function cloneSettings(value) {
  return JSON.parse(JSON.stringify(value));
}

function mergeSettings(defaults, stored) {
  if (Array.isArray(defaults)) {
    return Array.isArray(stored) ? stored : cloneSettings(defaults);
  }
  if (!defaults || typeof defaults !== "object") {
    return stored === undefined ? defaults : stored;
  }
  if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
    return cloneSettings(defaults);
  }

  return Object.fromEntries(
    Object.entries(defaults).map(([key, defaultValue]) => [
      key,
      mergeSettings(defaultValue, stored[key]),
    ]),
  );
}

export function readAdminSettings() {
  try {
    const stored = window.localStorage.getItem(ADMIN_SETTINGS_STORAGE_KEY);
    if (!stored) return { settings: cloneSettings(defaultAdminSettings), error: "" };
    const parsed = JSON.parse(stored);
    const settings = mergeSettings(defaultAdminSettings, parsed);
    settings.payments.methods = settings.payments.methods.filter(
      (method) => method.id !== "safepay",
    );
    if (settings.payments.defaultMethod === "safepay") {
      settings.payments.defaultMethod =
        settings.payments.methods.find((method) => method.enabled)?.id ?? "";
    }
    return {
      settings,
      error: "",
    };
  } catch {
    return {
      settings: cloneSettings(defaultAdminSettings),
      error: "Saved settings could not be read. Defaults are shown until you save again.",
    };
  }
}
