import { Outlet, useLocation } from "react-router-dom";
import AnnouncementBar from "../AnnouncementBar.jsx";
import Footer from "../Footer/footer.jsx";
import Header from "../Header/header.jsx";
import NewsletterSection from "../../home/NewsletterSection.jsx";

function SiteLayout() {
  const { pathname } = useLocation();
  const activePage =
    pathname === "/"
      ? "home"
      : pathname === "/products" ||
          pathname.startsWith("/categories/") ||
          pathname.startsWith("/product/") ||
          pathname === "/wishlist"
        ? "shop"
        : pathname === "/about"
          ? "about"
          : "";
  const showNewsletter =
    pathname !== "/about" &&
    pathname !== "/virtual-try-on" &&
    pathname !== "/size-recommendations" &&
    pathname !== "/cart" &&
    pathname !== "/checkout" &&
    pathname !== "/orders" &&
    pathname !== "/order-confirmation" &&
    pathname !== "/profile" &&
    pathname !== "/settings";

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#fffaf6]">
      <AnnouncementBar />
      <Header activePage={activePage} />
      <Outlet />
      {showNewsletter && <NewsletterSection />}
      <Footer />
    </div>
  );
}

export default SiteLayout;
