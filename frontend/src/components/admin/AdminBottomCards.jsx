import { useNavigate } from "react-router-dom";
import {
  Activity,
  Box,
  Image,
  Settings,
  ShoppingBag,
  ShoppingCart,
  Tag,
  UserRound,
} from "lucide-react";

export function QuickActionsCard() {
  const navigate = useNavigate();

  const actions = [
    { label: "Add Product", icon: Tag, highlighted: true, to: "/admin/products" },
    { label: "View Orders", icon: ShoppingCart, highlighted: false, to: "/admin/orders" },
    { label: "Manage Banners", icon: Image, highlighted: false },
    { label: "Store Settings", icon: Settings, highlighted: false },
  ];

  return (
    <article className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="text-[17px] font-extrabold text-[#302319]">Quick Actions</h2>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {actions.map(({ label, icon: Icon, highlighted, to }) => (
          <button
            key={label}
            type="button"
            onClick={() => {
              if (to) navigate(to);
              else if (label === "Manage Banners") navigate("/admin/cms");
              else navigate("/admin/settings");
            }}
            className={`flex min-h-[86px] flex-col items-center justify-center gap-2 rounded-[12px] border text-[12px] font-extrabold text-[#302319] ${
              highlighted
                ? "border-[#cfaa70] bg-[#fff2dc]"
                : "border-[#eee3d3] bg-white"
            }`}
          >
            <Icon size={27} strokeWidth={1.8} className="text-[#704316]" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </article>
  );
}

const activityIcons = {
  cart: ShoppingBag,
  box: Box,
  user: UserRound,
  settings: Settings,
};

function formatRelativeTime(value) {
  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 1000),
  );
  if (elapsedSeconds < 60) return "Just now";
  if (elapsedSeconds < 3600) return `${Math.floor(elapsedSeconds / 60)}m ago`;
  if (elapsedSeconds < 86400) return `${Math.floor(elapsedSeconds / 3600)}h ago`;
  return `${Math.floor(elapsedSeconds / 86400)}d ago`;
}

export function RecentActivityCard({
  notifications = [],
  isLoading = false,
  hasError = false,
}) {
  const navigate = useNavigate();
  return (
    <article className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
          <Activity size={23} className="text-[#a66b24]" aria-hidden="true" />
          Recent Activity
        </h2>
        <button type="button" onClick={() => navigate("/admin/analytics")} className="text-[11px] font-extrabold text-[#a66b24] hover:text-[#704316]">
          View All →
        </button>
      </div>
      <div className="mt-3">
        {notifications.map((notification, index) => {
          const icon =
            notification.notification_type === "order"
              ? "cart"
              : notification.notification_type === "review"
                ? "box"
                : notification.notification_type === "system"
                  ? "user"
                  : "settings";
          const Icon = activityIcons[icon];
          return (
            <div
              key={notification.id}
              className={`grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-2 py-3 ${
                index < notifications.length - 1 ? "border-b border-[#f2e8da]" : ""
              }`}
            >
              <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-[#fff0d6] text-[#5d8a3c]">
                <Icon size={18} strokeWidth={1.9} aria-hidden="true" />
              </span>
              <p className="min-w-0 text-[11px] font-bold leading-tight text-[#302319]">
                <span className="block font-extrabold">{notification.title}</span>
                <span className="mt-0.5 block font-medium">{notification.message}</span>
              </p>
              <time
                dateTime={notification.created_at}
                className="whitespace-nowrap text-[10px] text-[#725f4b]"
              >
                {formatRelativeTime(notification.created_at)}
              </time>
            </div>
          );
        })}
        {!isLoading && notifications.length === 0 && (
          <p className="py-6 text-center text-[12px] text-[#604f40]">
            {hasError
              ? "Activity data is unavailable."
              : "No recent customer or store activity."}
          </p>
        )}
        {isLoading && (
          <p className="py-6 text-center text-[12px] text-[#604f40]">
            Loading activity…
          </p>
        )}
      </div>
    </article>
  );
}
