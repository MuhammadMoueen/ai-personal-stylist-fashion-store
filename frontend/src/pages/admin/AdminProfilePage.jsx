import { useEffect, useRef, useState } from "react";
import { Camera, Mail, Phone, Save, UserRound } from "lucide-react";
import { useLocation } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import { useAuth } from "../../context/useAuth.js";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

const allowedAvatarTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

function getPasswordStrength(password) {
  if (!password) return { score: 0, label: "Not entered" };
  const checks = [
    password.length >= 8,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ];
  const score = checks.filter(Boolean).length;
  return {
    score,
    label:
      score < 3 ? "Weak" : score < 4 ? "Fair" : score < 5 ? "Strong" : "Very strong",
  };
}

function AdminProfilePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
    avatar: "",
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState(null);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [password, setPassword] = useState({
    old_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState(null);
  const fileInputRef = useRef(null);
  const { user, refreshAuth } = useAuth();
  const location = useLocation();
  const passwordStrength = getPasswordStrength(password.new_password);
  const avatarUrl =
    avatarPreview ||
    resolveMediaUrl(profile.avatar || user?.avatar) ||
    "";

  useEffect(() => {
    let active = true;
    apiRequest("/auth/profile/")
      .then((loadedProfile) => {
        if (!active) return;
        setProfile({
          full_name: loadedProfile.full_name || user?.full_name || "",
          email: loadedProfile.email || user?.email || "",
          phone: loadedProfile.phone || "",
          avatar: loadedProfile.avatar || "",
        });
        setProfileMessage(null);
      })
      .catch((error) => {
        if (active) {
          setProfileMessage({ type: "error", text: error.message });
        }
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.email, user?.full_name]);

  useEffect(() => {
    if (window.location.hash === "#change-password") {
      window.setTimeout(() => {
        document.getElementById("change-password")?.scrollIntoView({
          block: "start",
        });
      }, 0);
    }
    return undefined;
  }, [location.hash]);

  useEffect(
    () => () => {
      if (avatarPreview.startsWith("blob:")) {
        URL.revokeObjectURL(avatarPreview);
      }
    },
    [avatarPreview],
  );

  const updateProfile = (event) => {
    setProfile((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const selectAvatar = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!allowedAvatarTypes.has(file.type)) {
      setProfileMessage({
        type: "error",
        text: "Choose a JPG, PNG, or WebP profile picture.",
      });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileMessage({
        type: "error",
        text: "The profile picture must be no larger than 5 MB.",
      });
      return;
    }
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
    setProfileMessage({
      type: "info",
      text: "Preview ready. Save your profile to upload the picture.",
    });
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (!profile.full_name.trim() || !profile.email.trim()) {
      setProfileMessage({
        type: "error",
        text: "Name and email are required.",
      });
      return;
    }
    setProfileSaving(true);
    setProfileMessage(null);
    try {
      const body = new FormData();
      body.append("full_name", profile.full_name.trim());
      body.append("email", profile.email.trim());
      body.append("phone", profile.phone.trim());
      if (avatarFile) body.append("avatar", avatarFile);
      const savedProfile = await apiRequest("/auth/profile/", {
        method: "PATCH",
        body,
      });
      setProfile({
        full_name: savedProfile.full_name || "",
        email: savedProfile.email || "",
        phone: savedProfile.phone || "",
        avatar: savedProfile.avatar || "",
      });
      setAvatarFile(null);
      setAvatarPreview("");
      await refreshAuth();
      setProfileMessage({
        type: "success",
        text: "Your profile and picture were saved.",
      });
    } catch (error) {
      setProfileMessage({ type: "error", text: error.message });
    } finally {
      setProfileSaving(false);
    }
  };

  const updatePassword = (event) => {
    setPassword((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
    setPasswordMessage(null);
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (password.new_password !== password.confirm_password) {
      setPasswordMessage({
        type: "error",
        text: "The new password and confirmation do not match.",
      });
      return;
    }
    if (passwordStrength.score < 3) {
      setPasswordMessage({
        type: "error",
        text: "Choose a stronger password with at least 8 characters and a mix of character types.",
      });
      return;
    }
    setPasswordSaving(true);
    setPasswordMessage(null);
    try {
      const response = await apiRequest("/auth/password/", {
        method: "POST",
        body: password,
      });
      setPassword({
        old_password: "",
        new_password: "",
        confirm_password: "",
      });
      setPasswordMessage({ type: "success", text: response.detail });
    } catch (error) {
      setPasswordMessage({ type: "error", text: error.message });
    } finally {
      setPasswordSaving(false);
    }
  };

  const messageClass = (message) =>
    message?.type === "error"
      ? "border-[#dfb3a6] bg-[#f8e8df] text-[#8a3d2e]"
      : message?.type === "success"
        ? "border-[#c9d8bd] bg-[#edf4e9] text-[#486a37]"
        : "border-[#dfc89e] bg-[#fff3dc] text-[#704316]";

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Dashboard"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Admin Profile"
          subtitle="Manage your administrator profile and password."
          showWelcome={false}
        />
        <div
          className="mx-auto w-full max-w-[900px] px-4 py-7 sm:px-6"
          style={{ zoom: "var(--admin-content-zoom, 1)" }}
        >
          {profileMessage && (
            <p
              role={profileMessage.type === "error" ? "alert" : "status"}
              className={`mb-4 rounded-[10px] border px-4 py-3 text-[12px] font-bold ${messageClass(profileMessage)}`}
            >
              {profileMessage.text}
            </p>
          )}
          <form
            onSubmit={saveProfile}
            className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 sm:p-7"
          >
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Choose a profile picture"
                  className="relative block rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a66b24]"
                >
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt="Admin profile"
                      className="h-[96px] w-[96px] rounded-full object-cover"
                    />
                  ) : (
                    <span className="grid h-[96px] w-[96px] place-items-center rounded-full bg-[#f4eadc] text-[#704316]">
                      <UserRound size={38} aria-hidden="true" />
                    </span>
                  )}
                  <span className="absolute bottom-0 right-0 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#704316] text-white">
                    <Camera size={17} aria-hidden="true" />
                  </span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={selectAvatar}
                  className="sr-only"
                  aria-label="Upload profile picture"
                />
              </div>
              <div>
                <h1 className="font-display text-[24px] font-bold text-[#302319]">
                  {profile.full_name || user?.full_name || "Admin"}
                </h1>
                <p className="text-[12px] text-[#604f40]">Staff Administrator</p>
                <p className="mt-1 text-[10px] text-[#796754]">
                  JPG, PNG, or WebP · up to 5 MB
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <label className="text-[12px] font-extrabold text-[#302319]">
                Full Name
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <UserRound size={17} className="mr-2 text-[#604f40]" />
                  <input
                    name="full_name"
                    value={profile.full_name}
                    onChange={updateProfile}
                    required
                    maxLength={150}
                    className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                  />
                </span>
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Email
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <Mail size={17} className="mr-2 text-[#604f40]" />
                  <input
                    name="email"
                    type="email"
                    value={profile.email}
                    onChange={updateProfile}
                    required
                    className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                  />
                </span>
              </label>
              <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
                Phone
                <span className="mt-1 flex h-11 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3 sm:max-w-[calc(50%-0.5rem)]">
                  <Phone size={17} className="mr-2 text-[#604f40]" />
                  <input
                    name="phone"
                    type="tel"
                    value={profile.phone}
                    onChange={updateProfile}
                    maxLength={30}
                    className="min-w-0 flex-1 bg-transparent text-[13px] outline-none"
                  />
                </span>
              </label>
            </div>
            <button
              type="submit"
              disabled={profileSaving || profileLoading}
              className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#704316] text-[13px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-6"
            >
              <Save size={17} aria-hidden="true" />
              {profileSaving ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <section
            id="change-password"
            className="mt-5 scroll-mt-5 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 sm:p-7"
          >
            <h2 className="font-display text-[22px] font-bold text-[#302319]">
              Change Password
            </h2>
            <p className="mt-1 text-[12px] text-[#604f40]">
              Verify your current password before choosing a new one.
            </p>
            {passwordMessage && (
              <p
                role={passwordMessage.type === "error" ? "alert" : "status"}
                className={`mt-4 rounded-[10px] border px-4 py-3 text-[12px] font-bold ${messageClass(passwordMessage)}`}
              >
                {passwordMessage.text}
              </p>
            )}
            <form onSubmit={changePassword} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
                Current Password
                <input
                  name="old_password"
                  type="password"
                  autoComplete="current-password"
                  value={password.old_password}
                  onChange={updatePassword}
                  required
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] outline-none focus:border-[#a66b24]"
                />
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                New Password
                <input
                  name="new_password"
                  type="password"
                  autoComplete="new-password"
                  value={password.new_password}
                  onChange={updatePassword}
                  required
                  minLength={8}
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] outline-none focus:border-[#a66b24]"
                />
                <span className="mt-1 block text-[10px] font-medium text-[#796754]">
                  Strength: {passwordStrength.label} · use upper/lowercase,
                  numbers, and symbols.
                </span>
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Confirm New Password
                <input
                  name="confirm_password"
                  type="password"
                  autoComplete="new-password"
                  value={password.confirm_password}
                  onChange={updatePassword}
                  required
                  minLength={8}
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] outline-none focus:border-[#a66b24]"
                />
              </label>
              <button
                type="submit"
                disabled={passwordSaving}
                className="mt-1 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#704316] text-[13px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto sm:px-6"
              >
                <Save size={17} aria-hidden="true" />
                {passwordSaving ? "Updating..." : "Update Password"}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}

export default AdminProfilePage;
