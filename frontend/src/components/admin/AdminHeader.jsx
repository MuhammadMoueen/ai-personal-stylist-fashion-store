import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  LogOut,
  Menu,
  Minus,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  UserRound,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import adminAvatar from "../../assets/profile/1.webp";
import { useAuth } from "../../context/useAuth.js";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

const ZOOM_STORAGE_KEY = "ai-fashion-admin-content-zoom";
const MIN_ZOOM = 80;
const MAX_ZOOM = 120;
const ZOOM_STEP = 10;

function getStoredZoom() {
  try {
    const storedZoom = Number(window.localStorage.getItem(ZOOM_STORAGE_KEY));
    return Number.isFinite(storedZoom) && storedZoom >= MIN_ZOOM && storedZoom <= MAX_ZOOM
      ? storedZoom
      : 100;
  } catch {
    return 100;
  }
}

function AdminHeader({
  onOpenSidebar,
  title = "Welcome Back, Admin",
  subtitle = "Here's what's happening in your store today.",
  showWelcome = true,
}) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationError, setNotificationError] = useState("");
  const [notificationBusyId, setNotificationBusyId] = useState(null);
  const [zoom, setZoom] = useState(getStoredZoom);
  const menuRef = useRef(null);
  const displayName = user?.full_name || user?.first_name || "Admin";
  const avatarUrl = resolveMediaUrl(user?.avatar) || adminAvatar;

  useEffect(() => {
    if (!user?.is_staff) return undefined;
    let active = true;
    const loadNotifications = async () => {
      try {
        const [notificationPage, count] = await Promise.all([
          apiRequest("/notifications/"),
          apiRequest("/notifications/unread_count/"),
        ]);
        if (!active) return;
        setNotifications(
          Array.isArray(notificationPage)
            ? notificationPage
            : notificationPage?.results || [],
        );
        setUnreadCount(Number(count?.unread_count || 0));
        setNotificationError("");
      } catch (error) {
        if (active) setNotificationError(error.message);
      }
    };
    loadNotifications();
    const intervalId = window.setInterval(loadNotifications, 30000);
    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [user?.id, user?.is_staff]);

  useEffect(() => {
    document.documentElement.style.setProperty(
      "--admin-content-zoom",
      String(zoom / 100),
    );
    try {
      window.localStorage.setItem(ZOOM_STORAGE_KEY, String(zoom));
    } catch {
      // Zoom still works for the current page when browser storage is unavailable.
    }
  }, [zoom]);

  useEffect(() => {
    const closeMenus = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setNotificationsOpen(false);
        setProfileOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setNotificationsOpen(false);
        setProfileOpen(false);
        setLogoutConfirmOpen(false);
        setLogoutError("");
      }
    };
    document.addEventListener("mousedown", closeMenus);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", closeMenus);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const logout = async () => {
    setLogoutError("");
    try {
      if (user) await signOut();
      setLogoutConfirmOpen(false);
      navigate("/login", { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    }
  };

  const updateZoom = (value) => {
    setZoom(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value)));
  };

  const markNotificationRead = async (notification) => {
    if (notification.is_read) return;
    setNotificationBusyId(notification.id);
    try {
      const updated = await apiRequest(
        `/notifications/${notification.id}/read/`,
        { method: "POST" },
      );
      setNotifications((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setUnreadCount((current) => Math.max(0, current - 1));
      setNotificationError("");
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setNotificationBusyId(null);
    }
  };

  const markAllNotificationsRead = async () => {
    setNotificationBusyId("all");
    try {
      await apiRequest("/notifications/read-all/", { method: "POST" });
      setNotifications((current) =>
        current.map((item) => ({ ...item, is_read: true })),
      );
      setUnreadCount(0);
      setNotificationError("");
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setNotificationBusyId(null);
    }
  };

  const deleteNotification = async (notification) => {
    if (!window.confirm("Delete this notification?")) return;
    setNotificationBusyId(notification.id);
    try {
      await apiRequest(`/notifications/${notification.id}/`, {
        method: "DELETE",
      });
      setNotifications((current) =>
        current.filter((item) => item.id !== notification.id),
      );
      if (!notification.is_read) {
        setUnreadCount((current) => Math.max(0, current - 1));
      }
      setNotificationError("");
    } catch (error) {
      setNotificationError(error.message);
    } finally {
      setNotificationBusyId(null);
    }
  };

  const getNotificationUrl = (notification) => {
    if (notification.action_url?.startsWith("/admin/")) {
      return notification.action_url;
    }
    if (notification.related_order) return "/admin/orders";
    if (notification.related_product) return "/admin/products";
    return "/admin/dashboard";
  };

  return (
    <header className="relative z-30 flex min-h-[88px] items-center justify-between border-b border-[#eadfce] bg-[#fffaf5] px-4 sm:px-7 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open admin sidebar"
          className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#eadbc7] text-[#352719] lg:hidden"
        >
          <Menu size={21} aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <h1 className="truncate text-[22px] font-extrabold leading-tight text-[#241a11] sm:text-[28px]">
          {showWelcome ? (
            <>
              {title} <span aria-hidden="true">👋</span>
            </>
          ) : (
            title
          )}
          </h1>
          <p className="mt-1 text-[12px] text-[#604f40] sm:text-[14px]">
            {subtitle}
          </p>
        </div>
      </div>

      <div ref={menuRef} className="ml-2 flex shrink-0 items-center gap-2 sm:ml-3 sm:gap-4">
        <div className="flex items-center gap-0.5 rounded-[10px] border border-[#eadfd1] bg-[#fdf9f2] p-1">
          <button
            type="button"
            onClick={() => updateZoom(zoom - ZOOM_STEP)}
            disabled={zoom <= MIN_ZOOM}
            aria-label="Zoom out"
            title="Zoom out"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#34291e] hover:bg-[#f2e7d8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Minus size={16} aria-hidden="true" />
          </button>
          <span className="hidden min-w-10 text-center text-[11px] font-bold text-[#604f40] sm:block">
            {zoom}%
          </span>
          <button
            type="button"
            onClick={() => updateZoom(zoom + ZOOM_STEP)}
            disabled={zoom >= MAX_ZOOM}
            aria-label="Zoom in"
            title="Zoom in"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#34291e] hover:bg-[#f2e7d8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plus size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => updateZoom(100)}
            disabled={zoom === 100}
            aria-label="Reset zoom"
            title="Reset zoom"
            className="grid h-8 w-8 place-items-center rounded-lg text-[#34291e] hover:bg-[#f2e7d8] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw size={15} aria-hidden="true" />
          </button>
        </div>
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((open) => !open);
              setProfileOpen(false);
            }}
            aria-label="View notifications"
            aria-expanded={notificationsOpen}
            className="relative grid h-[46px] w-[46px] place-items-center rounded-[12px] border border-[#eadfd1] bg-[#fdf9f2] text-[#34291e]"
          >
            <Bell size={24} strokeWidth={1.8} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -right-2 -top-2 grid h-5 min-w-5 place-items-center rounded-full border-2 border-[#fffaf5] bg-[#cf4b25] px-1 text-[9px] font-extrabold text-white">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </button>
          {notificationsOpen && (
            <section
              aria-label="Admin notifications"
              className="absolute right-0 top-full mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-[14px] border border-[#eadbc8] bg-white shadow-[0_14px_34px_rgba(83,48,16,.16)]"
            >
              <div className="flex items-center justify-between gap-2 border-b border-[#f0e5d6] px-3 py-3">
                <h2 className="text-[13px] font-extrabold text-[#302319]">
                  Notifications
                  {unreadCount > 0 && (
                    <span className="ml-2 text-[10px] font-bold text-[#a24737]">
                      {unreadCount} unread
                    </span>
                  )}
                </h2>
                <button
                  type="button"
                  disabled={!unreadCount || notificationBusyId === "all"}
                  onClick={markAllNotificationsRead}
                  className="text-[10px] font-bold text-[#704316] underline disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Mark all read
                </button>
              </div>
              {notificationError && (
                <p role="alert" className="m-3 rounded-lg bg-[#f8e8df] p-2 text-[11px] text-[#8a3d2e]">
                  {notificationError}
                </p>
              )}
              <div className="max-h-[min(420px,65vh)] overflow-y-auto">
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-[12px] text-[#604f40]">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.map((notification) => (
                    <article
                      key={notification.id}
                      className={`border-b border-[#f3eadf] px-3 py-3 last:border-0 ${
                        notification.is_read ? "bg-white" : "bg-[#fff8ed]"
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        <Link
                          to={getNotificationUrl(notification)}
                          onClick={() => {
                            markNotificationRead(notification);
                            setNotificationsOpen(false);
                          }}
                          className="min-w-0 flex-1"
                        >
                          <span className="flex items-center gap-2">
                            {!notification.is_read && (
                              <span className="h-2 w-2 shrink-0 rounded-full bg-[#cf4b25]" />
                            )}
                            <span className="text-[12px] font-extrabold text-[#302319]">
                              {notification.title}
                            </span>
                          </span>
                          <span className="mt-1 block text-[11px] leading-relaxed text-[#604a36]">
                            {notification.message}
                          </span>
                          <time
                            dateTime={notification.created_at}
                            className="mt-1 block text-[10px] text-[#796754]"
                          >
                            {new Date(notification.created_at).toLocaleString()}
                          </time>
                        </Link>
                        <div className="flex shrink-0 gap-1">
                          {!notification.is_read && (
                            <button
                              type="button"
                              disabled={notificationBusyId === notification.id}
                              onClick={() => markNotificationRead(notification)}
                              aria-label={`Mark ${notification.title} as read`}
                              title="Mark as read"
                              className="grid h-8 w-8 place-items-center rounded-full text-[#486a37] hover:bg-[#edf4e9] disabled:opacity-40"
                            >
                              <Check size={15} aria-hidden="true" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={notificationBusyId === notification.id}
                            onClick={() => deleteNotification(notification)}
                            aria-label={`Delete ${notification.title}`}
                            title="Delete notification"
                            className="grid h-8 w-8 place-items-center rounded-full text-[#a24737] hover:bg-[#f8e8df] disabled:opacity-40"
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </article>
                  ))
                )}
              </div>
            </section>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((open) => !open);
              setNotificationsOpen(false);
            }}
            aria-label="Open admin profile menu"
            aria-expanded={profileOpen}
            className="flex min-h-[52px] items-center gap-2 rounded-[14px] border border-[#eadfd1] bg-[#fdf9f2] px-2.5 text-left"
          >
            <img
              src={avatarUrl}
              alt={`${displayName} profile`}
              className="h-9 w-9 rounded-full object-cover"
            />
            <span className="hidden sm:block">
              <span className="block max-w-[110px] truncate text-[13px] font-extrabold text-[#302319]">
                {displayName}
              </span>
              <span className="block text-[10px] text-[#604a36]">
                {user?.is_superuser ? "Super Admin" : "Staff Admin"}
              </span>
            </span>
            <ChevronDown size={17} aria-hidden="true" />
          </button>
          {profileOpen && (
            <div role="menu" aria-label="Admin profile options" className="absolute right-0 top-full z-50 mt-2 w-48 rounded-[14px] border border-[#eadbc8] bg-white p-2 shadow-[0_14px_34px_rgba(83,48,16,.16)]">
              <Link
                to="/admin/profile"
                onClick={() => setProfileOpen(false)}
                role="menuitem"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-bold text-[#302319] hover:bg-[#f7eadb]"
              >
                <UserRound size={17} aria-hidden="true" />
                My Profile
              </Link>
              <Link
                to="/admin/settings/general"
                onClick={() => setProfileOpen(false)}
                role="menuitem"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-bold text-[#302319] hover:bg-[#f7eadb]"
              >
                <Settings size={17} aria-hidden="true" />
                Account Settings
              </Link>
              <Link
                to="/admin/profile#change-password"
                onClick={() => setProfileOpen(false)}
                role="menuitem"
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-bold text-[#302319] hover:bg-[#f7eadb]"
              >
                <Settings size={17} aria-hidden="true" />
                Change Password
              </Link>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false);
                  setLogoutError("");
                  setLogoutConfirmOpen(true);
                }}
                className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[13px] font-bold text-[#8a3d2e] hover:bg-[#f8e8df]"
              >
                <LogOut size={17} aria-hidden="true" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
      {logoutConfirmOpen && (
        <div
          className="fixed inset-0 z-[130] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setLogoutConfirmOpen(false);
              setLogoutError("");
            }
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-logout-title"
            className="w-full max-w-[420px] rounded-[18px] border border-[#eadbc8] bg-[#fffaf4] p-5 shadow-[0_20px_60px_rgba(31,20,12,.24)] sm:p-6"
          >
            <h2 id="admin-logout-title" className="text-[18px] font-extrabold text-[#302319]">
              Log out of Admin Dashboard?
            </h2>
            <p className="mt-2 text-[13px] leading-relaxed text-[#604f40]">
              Are you sure you want to log out of your admin session?
            </p>
            {logoutError && (
              <p role="alert" className="mt-3 rounded-lg bg-[#f8e8df] px-3 py-2 text-[12px] font-semibold text-[#8a3d2e]">
                {logoutError}
              </p>
            )}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setLogoutConfirmOpen(false);
                  setLogoutError("");
                }}
                className="min-h-10 rounded-full border border-[#cba775] px-5 text-[12px] font-extrabold text-[#704316]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={logout}
                className="min-h-10 rounded-full bg-[#704316] px-5 text-[12px] font-extrabold text-white"
              >
                Logout
              </button>
            </div>
          </section>
        </div>
      )}
    </header>
  );
}

export default AdminHeader;
