import heroBanner from "../assets/images/home/hero-section/Sunlit Beige Interior with Plants.webp";
import casualBanner from "../assets/images/home/trendingcollections/Casual Collection banner image.webp";
import winterBanner from "../assets/images/home/trendingcollections/Winter Collection banner image.webp";

export const ADMIN_CMS_STORAGE_KEY = "ai-fashion-admin-cms-v1";

export const initialCmsContent = [
  {
    id: "content-home",
    title: "Home",
    slug: "/",
    status: "Published",
    updated: "Nov 29, 2026 10:24 AM",
    views: 12460,
    description:
      "The main AI Fashion storefront landing page and customer shopping entry point.",
  },
  {
    id: "content-about",
    title: "About Us",
    slug: "/about",
    status: "Published",
    updated: "Nov 28, 2026 05:18 PM",
    views: 4980,
    description:
      "Learn about AI Fashion, its purpose, values, and customer experience.",
  },
  {
    id: "content-ai-stylist",
    title: "AI Stylist",
    slug: "/ai-stylist",
    status: "Published",
    updated: "Nov 27, 2026 04:09 PM",
    views: 8320,
    description:
      "AI-powered outfit recommendations and personalized fashion suggestions.",
  },
  {
    id: "content-size-guide",
    title: "Size Guide",
    slug: "/size-recommendations",
    status: "Published",
    updated: "Nov 26, 2026 11:47 AM",
    views: 5670,
    description:
      "Guidance and demo size recommendations for customer measurements.",
  },
  {
    id: "content-shop",
    title: "Shop",
    slug: "/products",
    status: "Published",
    updated: "Nov 25, 2026 09:32 PM",
    views: 7890,
    description:
      "Browse the complete fashion product catalog and collection filters.",
  },
  {
    id: "content-blog",
    title: "Blog",
    slug: "/blog",
    status: "Published",
    updated: "Nov 24, 2026 06:20 PM",
    views: 3940,
    description:
      "Fashion stories, seasonal guides, and shopping inspiration.",
  },
  {
    id: "content-faqs",
    title: "FAQs",
    slug: "/faqs",
    status: "Published",
    updated: "Nov 23, 2026 02:14 PM",
    views: 2310,
    description:
      "Answers to common customer questions about shopping and services.",
  },
  {
    id: "content-contact",
    title: "Contact Us",
    slug: "/contact",
    status: "Draft",
    updated: "Nov 22, 2026 11:06 AM",
    views: 1750,
    description:
      "Customer contact details and support information.",
  },
];

export const initialCmsBanners = [
  {
    id: "banner-home",
    title: "AI Fashion Collection",
    description: "Discover thoughtfully styled looks for every occasion.",
    placement: "Home Hero",
    image: heroBanner,
    status: "Active",
    startDate: "",
    endDate: "",
  },
  {
    id: "banner-casual",
    title: "Casual Collection",
    description: "Everyday pieces designed for effortless style.",
    placement: "Collection Feature",
    image: casualBanner,
    status: "Active",
    startDate: "",
    endDate: "",
  },
  {
    id: "banner-winter",
    title: "Winter Collection",
    description: "Layer up with the latest seasonal arrivals.",
    placement: "Campaign Strip",
    image: winterBanner,
    status: "Draft",
    startDate: "",
    endDate: "",
  },
];

function defaultCmsData() {
  return {
    pages: JSON.parse(JSON.stringify(initialCmsContent)).map((page) => ({
      ...page,
      body: page.body || page.description || "",
      featuredImage: page.featuredImage || "",
    })),
    banners: JSON.parse(JSON.stringify(initialCmsBanners)),
  };
}

export function readAdminCmsData() {
  try {
    const stored = window.localStorage.getItem(ADMIN_CMS_STORAGE_KEY);
    if (!stored) return { data: defaultCmsData(), error: "" };

    const parsed = JSON.parse(stored);
    if (!parsed || typeof parsed !== "object") {
      throw new Error("Stored CMS data has an invalid shape.");
    }

    const defaults = defaultCmsData();
    return {
      data: {
        pages: Array.isArray(parsed.pages)
          ? parsed.pages.map((page) => ({
              ...page,
              body: page.body || page.description || "",
              featuredImage: page.featuredImage || "",
            }))
          : defaults.pages,
        banners: Array.isArray(parsed.banners)
          ? parsed.banners
          : defaults.banners,
      },
      error: "",
    };
  } catch {
    return {
      data: defaultCmsData(),
      error: "Saved CMS data could not be read. Default demo content is shown.",
    };
  }
}

export function saveAdminCmsData(data) {
  try {
    window.localStorage.setItem(ADMIN_CMS_STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
