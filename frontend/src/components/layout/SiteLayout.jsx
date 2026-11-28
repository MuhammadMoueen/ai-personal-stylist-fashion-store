import { Outlet, useLocation } from "react-router-dom";
import Footer from "../common/Footer/footer.jsx";
import Header from "../common/Header/header.jsx";
import NewsletterSection from "../home/NewsletterSection.jsx";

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
    pathname !== "/about" && pathname !== "/virtual-try-on";

  return (
    <div className="flex min-h-screen w-full flex-col bg-[#fffaf6]">
      <Header activePage={activePage} />
      <Outlet />
      {showNewsletter && <NewsletterSection />}
      <Footer />
    </div>
  );
}

export default SiteLayout;
