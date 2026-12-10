
import { useEffect, useRef, useState } from "react";
import {
  Search,
  Heart,
  ShoppingCart,
  UserRound,
  ChevronDown,
  Menu,
  X,
  Settings,
  LogOut,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

import logo from "../../../assets/images/logo/logo.webp";
import { useShopState } from "../../../context/useShopState.js";
import { useAuth } from "../../../context/useAuth.js";

const navLinkClass =
  "inline-flex items-center gap-1 rounded-xl px-4 py-3 text-[14px] font-semibold text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a66b24]";

function Header({ activePage = "home" }) {
  const { cartCount, wishlistCount } = useShopState();
  const { isAuthenticated, isLoading: isAuthLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [shopOpen, setShopOpen] = useState(false);
  const [stylistOpen, setStylistOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const profileMenuRef = useRef(null);
  const mobileProfileMenuRef = useRef(null);

  const handleProfileClick = () => {
    if (isAuthLoading) return;
    setShopOpen(false);
    setStylistOpen(false);
    if (!isAuthenticated) {
      setProfileOpen(false);
      navigate("/signup");
      return;
    }
    setProfileOpen((open) => !open);
  };

  useEffect(() => {
    if (!profileOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target) &&
        (!mobileProfileMenuRef.current ||
          !mobileProfileMenuRef.current.contains(event.target))
      ) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  const handleLogout = async () => {
    setLogoutError("");
    try {
      if (isAuthenticated) await signOut();
      setProfileOpen(false);
      setMobileMenuOpen(false);
      navigate("/login");
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  const handleSearch = (event) => {
    event.preventDefault();
    const query = searchQuery.trim();
    navigate(query ? `/products?search=${encodeURIComponent(query)}` : "/products");
    setMobileMenuOpen(false);
  };

  return (
    <header className="relative z-50 w-full border-b border-[#ead9ca] bg-[#fffaf6]">
      <div className="mx-auto flex min-h-[72px] w-full max-w-[1920px] items-center justify-between gap-2 px-5 sm:gap-5 sm:px-8 lg:px-12">
        {/* Logo */}
        <Link
          to="/"
          className="flex shrink-0 items-center gap-3"
          aria-label="AI Fashion Home"
        >
          <img
            src={logo}
            alt="AI Fashion"
            className="h-10 w-10 object-contain sm:h-12 sm:w-12"
          />

          <div className="leading-tight">
            <h1 className="text-[21px] font-extrabold text-black sm:text-[23px]">
              AI Fashion
            </h1>
            <p className="text-[10px] font-medium text-[#4b3828] sm:text-[11px]">
              Personal Stylist & Smart Fashion Store
            </p>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-2 xl:flex">
          <Link
            to="/"
            className={
              activePage === "home"
                ? `${navLinkClass} relative after:absolute after:bottom-1 after:left-4 after:right-4 after:h-[2px] after:rounded-full after:bg-[#593719] after:content-['']`
                : navLinkClass
            }
          >
            Home
          </Link>

          {/* Shop Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShopOpen(!shopOpen);
                setStylistOpen(false);
              }}
              className={`${navLinkClass} ${
                activePage === "shop"
                  ? "bg-[#f5dfc2] text-[#593719] hover:bg-[#f5dfc2] hover:text-[#593719]"
                  : ""
              }`}
              aria-expanded={shopOpen}
            >
              Shop
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  shopOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {shopOpen && (
              <div className="absolute left-0 top-full mt-2 w-48 rounded-xl border border-[#ead9ca] bg-[#fffaf6] p-2 shadow-lg">
                {[
                  ["All Products", "/products"],
                  ["Women", "/categories/women"],
                  ["Men", "/categories/men"],
                  ["Ethnic", "/categories/ethnic"],
                  ["Casual", "/categories/casual"],
                  ["Formal", "/categories/formal"],
                ].map(([label, link]) => (
                  <Link
                    key={label}
                    to={link}
                    className="block rounded-lg px-3 py-2.5 text-sm text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* AI Stylist Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setStylistOpen(!stylistOpen);
                setShopOpen(false);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#593719] px-5 py-3 text-[14px] font-semibold text-white transition-colors duration-200 hover:bg-[#754c2a]"
              aria-expanded={stylistOpen}
            >
              AI Stylist
              <ChevronDown
                size={15}
                className={`transition-transform duration-200 ${
                  stylistOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {stylistOpen && (
              <div className="absolute left-0 top-full mt-2 w-60 rounded-xl border border-[#ead9ca] bg-[#fffaf6] p-2 shadow-lg">
                {[
                  ["AI Outfit Recommendations", "/ai-stylist"],
                  ["Virtual Try-On", "/virtual-try-on"],
                  ["AI Size Recommendations", "/size-recommendations"],
                ].map(([label, link]) => (
                  <Link
                    key={label}
                    to={link}
                    className="block rounded-lg px-3 py-2.5 text-sm text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
                  >
                    {label}
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link
            to="/about"
            className={
              activePage === "about"
                ? `${navLinkClass} relative after:absolute after:bottom-1 after:left-4 after:right-4 after:h-[2px] after:rounded-full after:bg-[#593719] after:content-['']`
                : navLinkClass
            }
          >
            About
          </Link>
        </nav>

        {/* Search */}
        <form
          onSubmit={handleSearch}
          role="search"
          className="hidden min-w-[180px] max-w-[370px] flex-1 items-center rounded-full border border-[#ead9ca] bg-[#f5e9e0] px-4 py-2.5 transition-colors duration-200 focus-within:border-[#a66b24] md:flex"
        >
          <button
            type="submit"
            aria-label="Search products"
            className="shrink-0 text-[#593719]"
          >
            <Search size={19} aria-hidden="true" />
          </button>

          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search for clothes, brands, styles..."
            aria-label="Search for clothes, brands, styles"
            className="ml-3 w-full bg-transparent text-[12px] text-[#21170f] outline-none placeholder:text-[#755e4b]"
          />
        </form>

        {/* Action Icons */}
        <div className="hidden shrink-0 items-center gap-5 md:flex">
          <Link
            to="/wishlist"
            aria-label={
              wishlistCount > 0
                ? `Wishlist, ${wishlistCount} items`
                : "Wishlist"
            }
            className="relative text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
          >
            <Heart size={25} strokeWidth={1.8} />
            {wishlistCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#a66b24] px-1 text-[10px] font-bold text-white">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping Cart"
            className="relative text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
          >
            <ShoppingCart size={26} strokeWidth={1.8} />

            <span className="absolute -right-2 -top-2 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#593719] px-1 text-[10px] font-bold text-white">
              {cartCount > 99 ? "99+" : cartCount}
            </span>
          </Link>

          <div ref={profileMenuRef} className="relative">
            <button
              type="button"
              onClick={handleProfileClick}
              aria-label={isAuthenticated ? "My Account" : "Sign up"}
              aria-expanded={isAuthenticated ? profileOpen : undefined}
              aria-haspopup={isAuthenticated ? "menu" : undefined}
              disabled={isAuthLoading}
              className="grid h-10 w-10 place-items-center rounded-full text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
            >
              <UserRound size={25} strokeWidth={1.8} />
            </button>
            {profileOpen && (
              <div
                role="menu"
                aria-label="Account menu"
                className="absolute right-0 top-full z-[100] mt-2 w-52 origin-top-right rounded-[14px] border border-[#ead9ca] bg-[#fffaf6] p-2 shadow-[0_14px_34px_rgba(83,48,16,.16)] transition"
              >
                {logoutError && (
                  <p role="alert" className="px-3 py-2 text-xs text-[#8a3d2e]">
                    {logoutError}
                  </p>
                )}
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-[#21170f] transition-colors hover:bg-[#f6eadb] hover:text-[#704316]"
                    >
                      <UserRound size={18} aria-hidden="true" />
                      My Profile
                    </Link>
                    <Link
                      to="/settings"
                      onClick={() => setProfileOpen(false)}
                      role="menuitem"
                      className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-[#21170f] transition-colors hover:bg-[#f6eadb] hover:text-[#704316]"
                    >
                      <Settings size={18} aria-hidden="true" />
                      Settings
                    </Link>
                    <button
                      type="button"
                      onClick={handleLogout}
                      role="menuitem"
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#8a3d2e] transition-colors hover:bg-[#f8e8df] hover:text-[#8a3d2e]"
                    >
                      <LogOut size={18} aria-hidden="true" />
                      Logout
                    </button>
                  </>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Mobile Account and Menu Buttons */}
        <div ref={mobileProfileMenuRef} className="relative flex items-center gap-1 xl:hidden">
          <button
            type="button"
            onClick={handleProfileClick}
            className="grid h-10 w-10 place-items-center rounded-lg text-[#21170f] transition-colors hover:bg-transparent hover:text-[#a66b24]"
            aria-label={isAuthenticated ? "My Account" : "Sign up"}
            aria-haspopup={isAuthenticated ? "menu" : undefined}
            aria-expanded={isAuthenticated ? profileOpen : undefined}
            disabled={isAuthLoading}
          >
            <UserRound size={23} />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="rounded-lg p-2 text-[#21170f] transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24]"
            aria-label="Toggle navigation"
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X size={25} /> : <Menu size={25} />}
          </button>

          {profileOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              className="absolute right-0 top-full z-[100] mt-2 w-52 origin-top-right rounded-[14px] border border-[#ead9ca] bg-[#fffaf6] p-2 shadow-[0_14px_34px_rgba(83,48,16,.16)]"
            >
              {logoutError && (
                <p role="alert" className="px-3 py-2 text-xs text-[#8a3d2e]">
                  {logoutError}
                </p>
              )}
              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-[#21170f] hover:bg-[#f6eadb] hover:text-[#704316]"
                  >
                    <UserRound size={18} aria-hidden="true" />
                    My Profile
                  </Link>
                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-[#21170f] hover:bg-[#f6eadb] hover:text-[#704316]"
                  >
                    <Settings size={18} aria-hidden="true" />
                    Settings
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-[#8a3d2e] hover:bg-[#f8e8df] hover:text-[#8a3d2e]"
                  >
                    <LogOut size={18} aria-hidden="true" />
                    Logout
                  </button>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="border-t border-[#ead9ca] bg-[#fffaf6] px-5 py-4 xl:hidden">
          <form
            onSubmit={handleSearch}
            role="search"
            className="mb-4 flex items-center rounded-full border border-[#ead9ca] bg-[#f5e9e0] px-4 py-3"
          >
            <button
              type="submit"
              aria-label="Search products"
              className="text-[#593719]"
            >
              <Search size={18} aria-hidden="true" />
            </button>
            <input
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search clothes and styles..."
              aria-label="Search clothes and styles"
              className="ml-3 w-full bg-transparent text-sm outline-none"
            />
          </form>

          <nav className="flex flex-col gap-1">
            {[
              ["Home", "/"],
              ["All Products", "/products"],
              ["Women", "/categories/women"],
              ["Men", "/categories/men"],
              ["AI Stylist", "/ai-stylist"],
              ["Virtual Try-On", "/virtual-try-on"],
              ["AI Size Recommendations", "/size-recommendations"],
              ["About", "/about"],
              ["Wishlist", "/wishlist"],
              ["My Orders", "/orders"],
              ["My Profile", "/profile"],
              ["Shopping Cart", "/cart"],
            ].map(([label, link]) => (
              <Link
                key={label}
                to={link}
                onClick={() => setMobileMenuOpen(false)}
                className={`rounded-lg px-3 py-3 text-sm font-semibold transition-colors duration-200 hover:bg-transparent hover:text-[#a66b24] ${
                  activePage === "shop" && link === "/products"
                    ? "bg-[#f5dfc2] text-[#593719]"
                    : "text-[#21170f]"
                }`}
              >
                {label}
              </Link>
            ))}
          </nav>
        </div>
      )}
    </header>
  );
}

export default Header;
