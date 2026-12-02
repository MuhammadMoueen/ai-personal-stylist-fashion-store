import { useEffect, useRef, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  ClipboardList,
  LayoutDashboard,
  Layers3,
  Mail,
  Package,
  Settings,
  Tag,
  Users,
  X,
  ExternalLink,
  Sparkles,
  Ruler,
  PanelTop,
} from "lucide-react";
import websiteLogo from "../../assets/images/logo/logo.webp";
import { Link, useLocation } from "react-router-dom";

const navItems = [
  { label: "Dashboard", icon: LayoutDashboard, to: "/admin/dashboard" },
  { label: "Orders", icon: ClipboardList, count: "24", to: "/admin/orders" },
  { label: "Products", icon: Package, to: "/admin/products" },
  { label: "Collections", icon: Layers3, to: "/admin/collections" },
  { label: "Newsletter", icon: Mail, to: "/admin/newsletter" },
  { label: "Customers", icon: Users, to: "/admin/customers" },
  { label: "AI Stylist", icon: Sparkles, to: "/admin/ai-stylist" },
  { label: "Size Data", icon: Ruler, to: "/admin/size-data" },
  { label: "Analytics", icon: BarChart3, to: "/admin/analytics" },
  { label: "Coupons & Offers", icon: Tag, to: "/admin/coupons-offers" },
];

const SIDEBAR_WIDTH_KEY = "ai-fashion-admin-sidebar-width";
const DEFAULT_SIDEBAR_WIDTH = 224;
const MIN_SIDEBAR_WIDTH = 200;
const MAX_SIDEBAR_WIDTH = 360;

function getStoredSidebarWidth() {
  try {
    const storedWidth = Number(window.localStorage.getItem(SIDEBAR_WIDTH_KEY));
    return Number.isFinite(storedWidth)
      ? Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, storedWidth))
      : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

function AdminSidebar({ open, onClose, activeItem = "Dashboard" }) {
  const location = useLocation();
  const cmsRouteActive =
    location.pathname === "/admin/cms" ||
    location.pathname.startsWith("/admin/cms/");
  const [cmsOpen, setCmsOpen] = useState(cmsRouteActive);
  const [sidebarWidth, setSidebarWidth] = useState(getStoredSidebarWidth);
  const resizeStartRef = useRef(null);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--admin-sidebar-width",
      `${sidebarWidth}px`,
    );
    try {
      window.localStorage.setItem(SIDEBAR_WIDTH_KEY, String(sidebarWidth));
    } catch {
      // The sidebar remains usable when browser storage is unavailable.
    }
  }, [sidebarWidth]);

  useEffect(() => {
    const resizeSidebar = (event) => {
      if (!resizeStartRef.current) return;
      const { pointerX, width } = resizeStartRef.current;
      const nextWidth = Math.round(
        Math.min(
          MAX_SIDEBAR_WIDTH,
          Math.max(MIN_SIDEBAR_WIDTH, width + event.clientX - pointerX),
        ),
      );
      setSidebarWidth(nextWidth);
    };
    const stopResizing = () => {
      resizeStartRef.current = null;
    };

    window.addEventListener("pointermove", resizeSidebar);
    window.addEventListener("pointerup", stopResizing);
    window.addEventListener("pointercancel", stopResizing);
    return () => {
      window.removeEventListener("pointermove", resizeSidebar);
      window.removeEventListener("pointerup", stopResizing);
      window.removeEventListener("pointercancel", stopResizing);
    };
  }, []);

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close admin sidebar"
          onClick={onClose}
          className="fixed inset-0 z-[70] bg-black/40 lg:hidden"
        />
      )}
      <aside
        style={{ width: `min(${sidebarWidth}px, 80vw)` }}
        className={`fixed inset-y-0 left-0 z-[80] flex flex-col bg-[#23190f] text-[#f8eddf] shadow-2xl transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[88px] shrink-0 items-center gap-3 px-5">
          <img
            src={websiteLogo}
            alt="AI Fashion"
            className="h-10 w-12 shrink-0 object-contain"
          />
          <div>
            <p className="text-[22px] font-extrabold leading-none">AI Fashion</p>
            <p className="mt-1 text-[13px] font-semibold text-[#d9c8b5]">Admin Dashboard</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="ml-auto grid h-9 w-9 place-items-center rounded-lg text-white lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="admin-sidebar-scrollbar-hidden mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-3" aria-label="Admin navigation">
          {navItems.map(({ label, icon: Icon, count, to }) => {
            const active = label === activeItem;
            const content = (
              <>
                <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
                <span>{label}</span>
                {count && (
                  <span className="ml-auto grid h-7 min-w-7 place-items-center rounded-full bg-[#d9a52b] px-2 text-[12px] font-extrabold text-white">
                    {count}
                  </span>
                )}
              </>
            );
            return to ? (
              <Link
                key={label}
                to={to}
                onClick={onClose}
                className={`mb-1 flex min-h-[48px] items-center gap-3 rounded-[10px] px-3 text-[14px] font-bold ${
                  active
                    ? "bg-[linear-gradient(90deg,#b88531,#d4a83d)] text-white"
                    : "text-[#d9cbbd] hover:bg-white/5"
                }`}
              >
                {content}
              </Link>
            ) : (
              <button
                key={label}
                type="button"
                onClick={onClose}
                className="mb-1 flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14px] font-bold text-[#d9cbbd] hover:bg-white/5"
              >
                {content}
              </button>
            );
          })}

          <div className="mb-1 rounded-[10px]">
            <button
              type="button"
              onClick={() => setCmsOpen((open) => !open)}
              aria-label="Toggle Content (CMS) submenu"
              aria-expanded={cmsOpen}
              aria-controls="admin-cms-submenu"
              className={`flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14px] font-bold ${
                activeItem === "Content (CMS)" || cmsRouteActive
                  ? "bg-[linear-gradient(90deg,#b88531,#d4a83d)] text-white"
                  : "text-[#d9cbbd] hover:bg-white/5"
              }`}
            >
              <PanelTop size={20} strokeWidth={1.8} aria-hidden="true" />
              <span className="flex-1">Content (CMS)</span>
              <ChevronDown
                size={16}
                className={`transition-transform ${cmsOpen ? "rotate-180" : ""}`}
                aria-hidden="true"
              />
            </button>
          </div>
          {cmsOpen && (
            <div
              id="admin-cms-submenu"
              className="ml-10 grid gap-1 border-l border-[#d1ae72]/30 pl-3 text-[12px] text-[#d9cbbd]"
            >
              {[
                { label: "Banners", to: "/admin/cms/banners" },
                { label: "Pages", to: "/admin/cms/pages" },
              ].map(({ label, to }) => {
                const active = location.pathname === to;
                return (
                  <Link
                    key={label}
                    to={to}
                    onClick={onClose}
                    aria-current={active ? "page" : undefined}
                    className={`rounded-r-md border-l-2 py-2 pl-3 ${
                      active
                        ? "border-[#d4a83d] bg-white/10 font-extrabold text-[#f3d7a7]"
                        : "border-transparent hover:text-white"
                    }`}
                  >
                    {label}
                  </Link>
                );
              })}
            </div>
          )}

          <Link
            to="/admin/settings"
            onClick={onClose}
            className={`mb-1 flex min-h-[48px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[14px] font-bold ${
              activeItem === "Settings"
                ? "bg-[linear-gradient(90deg,#b88531,#d4a83d)] text-white"
                : "text-[#d9cbbd] hover:bg-white/5"
            }`}
          >
            <Settings size={20} strokeWidth={1.8} aria-hidden="true" />
            Settings
          </Link>
        </nav>

        <div className="p-4">
          <Link
            to="/"
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="flex min-h-[42px] items-center justify-center gap-2 rounded-[10px] border border-[#d6a93f]/40 text-[13px] font-bold text-[#f3d7a7] hover:bg-white/5"
          >
            <ExternalLink size={17} aria-hidden="true" />
            View Store
          </Link>
        </div>
        <button
          type="button"
          aria-label="Resize admin sidebar"
          title="Drag to resize sidebar"
          onPointerDown={(event) => {
            if (window.innerWidth < 1024) return;
            event.preventDefault();
            resizeStartRef.current = {
              pointerX: event.clientX,
              width: sidebarWidth,
            };
          }}
          className="absolute inset-y-0 right-0 hidden w-1 cursor-col-resize touch-none bg-transparent transition-colors hover:bg-[#d4a83d]/60 focus-visible:bg-[#d4a83d]/60 lg:block"
        />
      </aside>
    </>
  );
}

export default AdminSidebar;
