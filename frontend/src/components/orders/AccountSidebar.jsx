import { useState } from "react";
import {
  CreditCard,
  Heart,
  LogOut,
  MapPin,
  Package,
  Settings,
  Shirt,
  UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import profileImage from "../../assets/profile/1.webp";
import { useAuth } from "../../context/useAuth.js";
import { resolveMediaUrl } from "../../lib/apiClient.js";

const accountLinks = [
  { label: "My Profile", icon: UserRound, to: "/profile" },
  { label: "My Orders", icon: Package, to: "/orders" },
  { label: "Wishlist", icon: Heart, to: "/wishlist" },
  { label: "Saved Styles", icon: Shirt, to: "/ai-stylist" },
  { label: "Addresses", icon: MapPin, to: "/profile" },
  { label: "Payment Methods", icon: CreditCard, to: "/payment-methods" },
  { label: "Settings", icon: Settings, to: "/settings" },
];

function AccountSidebar({
  activeItem = "My Orders",
  avatar,
  showDefaultAvatar = true,
}) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [logoutError, setLogoutError] = useState("");
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const displayName =
    user?.full_name ||
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    "Account";
  const displayAvatar =
    avatar ||
    resolveMediaUrl(user?.avatar) ||
    (showDefaultAvatar ? profileImage : "");

  const handleLogout = async () => {
    setLogoutError("");
    setIsLoggingOut(true);
    try {
      await signOut();
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <aside className="h-fit rounded-[18px] border border-[#eadbc8] bg-[#fffaf6] p-3 shadow-[0_8px_24px_rgba(83,48,16,.06)] md:sticky md:top-24">
      <div className="flex items-center gap-3 px-2 pb-4 pt-2">
        {displayAvatar ? (
          <img
            src={displayAvatar}
            alt={`${displayName} profile`}
            className="h-[46px] w-[46px] shrink-0 rounded-full object-cover"
          />
        ) : (
          <span
            aria-label="No profile picture"
            className="grid h-[46px] w-[46px] shrink-0 place-items-center rounded-full bg-[#f4dec0] text-[#704316]"
          >
            <UserRound size={22} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <p className="truncate text-[14px] font-extrabold text-[#302319]">
            {displayName}
          </p>
          <p className="mt-0.5 truncate text-[11px] text-[#604a36]">
            {user?.email || ""}
          </p>
        </div>
      </div>

      <nav aria-label="Account navigation" className="grid grid-cols-2 gap-1 md:grid-cols-1">
        {accountLinks.map(({ label, icon: Icon, to }) => {
          const isActive = activeItem === label;
          return (
            <Link
              key={label}
              to={to}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-[44px] items-center gap-3 rounded-[10px] px-3 text-[13px] font-bold ${
                isActive
                  ? "bg-[#704316] text-white"
                  : "text-[#302319] hover:bg-[#f6eadb] hover:text-[#704316]"
              }`}
            >
              <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 border-t border-[#eee3d5] pt-3">
        {logoutError && (
          <p role="alert" className="mb-2 rounded-lg bg-[#fff0eb] px-3 py-2 text-[11px] font-semibold text-[#9a3f35]">
            {logoutError}
          </p>
        )}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="flex min-h-[44px] w-full items-center gap-3 rounded-[10px] px-3 text-left text-[13px] font-bold text-[#302319] hover:bg-[#f6eadb] disabled:opacity-60"
        >
          <LogOut size={20} strokeWidth={1.8} aria-hidden="true" />
          {isLoggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>
    </aside>
  );
}

export default AccountSidebar;
