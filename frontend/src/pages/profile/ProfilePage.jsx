import { useEffect, useRef, useState } from "react";
import {
  CalendarDays,
  Camera,
  Check,
  Edit3,
  Home,
  Mail,
  Palette,
  Phone,
  Plus,
  Ruler,
  Shirt,
  Trash2,
  UserRound,
  X,
} from "lucide-react";
import Cropper from "react-easy-crop";
import AccountSidebar from "../../components/orders/AccountSidebar.jsx";
import { useAuth } from "../../context/useAuth.js";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";
import { createCroppedImageBlob } from "../../lib/cropImage.js";

const emptyAddress = {
  label: "",
  fullAddress: "",
  city: "",
  province: "",
  postalCode: "",
  isDefault: false,
};

const emptyPersonal = {
  fullName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
};

const emptyStyleProfile = {
  bodyType: "",
  stylePreference: "",
  topSize: "",
  bottomSize: "",
  colors: [],
};
const MAX_COLOR_PREFERENCES = 4;

function mapProfileResponse(profile) {
  return {
    personal: {
      fullName: profile.full_name || "",
      email: profile.email || "",
      phone: profile.phone || "",
      dateOfBirth: profile.date_of_birth || "",
      gender: profile.gender || "",
    },
    style: {
      bodyType: profile.body_type || "",
      stylePreference: profile.style_preference || "",
      topSize: profile.top_size || "",
      bottomSize: profile.bottom_size || "",
      colors: profile.color_preferences || [],
    },
  };
}

function mapAddressResponse(address) {
  return {
    id: address.id,
    label: address.label,
    fullAddress: address.full_address,
    city: address.city,
    province: address.province,
    postalCode: address.postal_code,
    isDefault: address.is_default,
  };
}

function mapAddressRequest(address) {
  return {
    label: address.label,
    full_address: address.fullAddress,
    city: address.city,
    province: address.province,
    postal_code: address.postalCode,
    is_default: address.isDefault,
  };
}

function Field({
  icon: Icon,
  label,
  value,
  name,
  type = "text",
  editing,
  onChange,
  required = true,
}) {
  return (
    <label className="grid min-w-0 grid-cols-[28px_minmax(0,1fr)] items-center gap-2">
      <Icon size={18} strokeWidth={1.8} className="text-[#704316]" aria-hidden="true" />
      <span className="text-[12px] font-extrabold text-[#302319] sm:text-[13px]">{label}</span>
      {editing ? (
        <input
          type={type}
          name={name}
          value={value}
          onChange={onChange}
          required={required}
          className="col-start-2 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold text-[#302319] outline-none focus:border-[#a66b24]"
        />
      ) : (
        <span className="col-start-2 h-11 w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-[10px] border border-[#e5d5c1] bg-[rgba(255,255,255,.75)] px-3 py-[12px] text-[13px] font-semibold text-[#302319]">
          {value || "Not provided"}
        </span>
      )}
    </label>
  );
}

function SelectField({ icon: Icon, label, name, value, options, editing, onChange }) {
  return (
    <label className="grid min-w-0 grid-cols-[28px_minmax(0,1fr)] items-center gap-2">
      <Icon size={18} strokeWidth={1.8} className="text-[#704316]" aria-hidden="true" />
      <span className="text-[12px] font-extrabold text-[#302319]">{label}</span>
      {editing ? (
        <select
          name={name}
          value={value}
          onChange={onChange}
          className="col-start-2 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold text-[#302319] outline-none focus:border-[#a66b24]"
        >
          <option value="">Not set</option>
          {options.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
      ) : (
        <span className="col-start-2 h-11 w-full overflow-hidden text-ellipsis whitespace-nowrap rounded-[10px] border border-[#e5d5c1] bg-white px-3 py-[12px] text-[13px] font-semibold text-[#302319]">
          {value}
        </span>
      )}
    </label>
  );
}

function ProfilePageContent() {
  const { user, refreshAuth } = useAuth();
  const [profileImageUrl, setProfileImageUrl] = useState("");
  const [profileImageError, setProfileImageError] = useState("");
  const imageInputRef = useRef(null);
  const colorInputRef = useRef(null);
  const [imageForCrop, setImageForCrop] = useState("");
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);

  const [personal, setPersonal] = useState(emptyPersonal);
  const [personalDraft, setPersonalDraft] = useState(emptyPersonal);
  const [personalEditing, setPersonalEditing] = useState(false);
  const [isSavingPersonal, setIsSavingPersonal] = useState(false);

  const [styleProfile, setStyleProfile] = useState(emptyStyleProfile);
  const [styleDraft, setStyleDraft] = useState(emptyStyleProfile);
  const [styleEditing, setStyleEditing] = useState(false);
  const [isSavingStyle, setIsSavingStyle] = useState(false);
  const [colorPickerValue, setColorPickerValue] = useState("#704316");
  const [colorPreferenceMessage, setColorPreferenceMessage] = useState("");

  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isSavingAddress, setIsSavingAddress] = useState(false);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [addressDraft, setAddressDraft] = useState(emptyAddress);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressError, setAddressError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest("/auth/profile/"),
      apiRequest("/auth/addresses/"),
    ])
      .then(([profile, savedAddresses]) => {
        if (!active) return;
        const mapped = mapProfileResponse(profile);
        setPersonal(mapped.personal);
        setPersonalDraft(mapped.personal);
        setStyleProfile(mapped.style);
        setStyleDraft(mapped.style);
        setProfileImageUrl(resolveMediaUrl(profile.avatar) || "");
        setAddresses(savedAddresses.map(mapAddressResponse));
      })
      .catch((error) => {
        if (active) setLoadError(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  useEffect(() => {
    if (!imageForCrop) return undefined;
    return () => URL.revokeObjectURL(imageForCrop);
  }, [imageForCrop]);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = window.setTimeout(() => setToast(""), 3000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const addColorPreference = (selectedColor) => {
    const color = selectedColor.toLowerCase();
    if (styleDraft.colors.length >= MAX_COLOR_PREFERENCES) {
      setColorPreferenceMessage("You can select up to 4 colors.");
      return;
    }
    if (styleDraft.colors.some((savedColor) => savedColor.toLowerCase() === color)) {
      setColorPreferenceMessage("That color is already selected.");
      return;
    }

    setStyleDraft((current) => ({ ...current, colors: [...current.colors, color] }));
    setColorPreferenceMessage("");
  };

  const removeColorPreference = (index) => {
    setStyleDraft((current) => ({
      ...current,
      colors: current.colors.filter((_color, colorIndex) => colorIndex !== index),
    }));
    setColorPreferenceMessage("");
  };

  const handleProfileImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setProfileImageError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileImageError("Please choose a JPG, PNG, or WEBP image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileImageError("Please choose an image smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setImageForCrop(URL.createObjectURL(file));
    event.target.value = "";
  };

  const saveCroppedAvatar = async () => {
    if (!imageForCrop || !croppedAreaPixels) return;
    setIsSavingAvatar(true);
    setProfileImageError("");
    try {
      const blob = await createCroppedImageBlob(imageForCrop, croppedAreaPixels);
      const formData = new FormData();
      formData.append("avatar", new File([blob], "profile-picture.jpg", { type: "image/jpeg" }));
      const response = await apiRequest("/auth/profile/", {
        method: "PATCH",
        body: formData,
      });
      setProfileImageUrl(resolveMediaUrl(response.avatar) || "");
      await refreshAuth();
      setImageForCrop("");
      setToast("Profile picture updated.");
    } catch (error) {
      setProfileImageError(error.message);
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const savePersonal = async (event) => {
    event.preventDefault();
    if (!personalDraft.fullName.trim() || !personalDraft.email.trim()) {
      setLoadError("Full name and email address are required.");
      return;
    }
    setIsSavingPersonal(true);
    setLoadError("");
    try {
      const response = await apiRequest("/auth/profile/", {
        method: "PATCH",
        body: {
          full_name: personalDraft.fullName.trim(),
          email: personalDraft.email.trim(),
          phone: personalDraft.phone.trim(),
          date_of_birth: personalDraft.dateOfBirth || null,
          gender: personalDraft.gender,
        },
      });
      const updated = mapProfileResponse(response).personal;
      setPersonal(updated);
      setPersonalDraft(updated);
      await refreshAuth();
      setPersonalEditing(false);
      setToast("Personal information saved.");
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setIsSavingPersonal(false);
    }
  };

  const saveStyle = async (event) => {
    event.preventDefault();
    setIsSavingStyle(true);
    setLoadError("");
    try {
      const response = await apiRequest("/auth/profile/", {
        method: "PATCH",
        body: {
          body_type: styleDraft.bodyType,
          style_preference: styleDraft.stylePreference,
          top_size: styleDraft.topSize,
          bottom_size: styleDraft.bottomSize,
          color_preferences: styleDraft.colors,
        },
      });
      const updated = mapProfileResponse(response).style;
      setStyleProfile(updated);
      setStyleDraft(updated);
      setStyleEditing(false);
      setColorPreferenceMessage("");
      setToast("Style profile saved.");
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setIsSavingStyle(false);
    }
  };

  const openAddAddress = () => {
    setAddressDraft(emptyAddress);
    setEditingAddressId(null);
    setAddressError("");
    setAddressModalOpen(true);
  };

  const openEditAddress = (address) => {
    setAddressDraft(address);
    setEditingAddressId(address.id);
    setAddressError("");
    setAddressModalOpen(true);
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    if (
      !addressDraft.label.trim() ||
      !addressDraft.fullAddress.trim() ||
      !addressDraft.city.trim() ||
      !addressDraft.province.trim() ||
      !addressDraft.postalCode.trim()
    ) {
      setAddressError("Please complete every address field.");
      return;
    }

    setIsSavingAddress(true);
    try {
      const response = await apiRequest(
        editingAddressId
          ? `/auth/addresses/${editingAddressId}/`
          : "/auth/addresses/",
        {
          method: editingAddressId ? "PATCH" : "POST",
          body: mapAddressRequest(addressDraft),
        },
      );
      const saved = mapAddressResponse(response);
      setAddresses((current) =>
        (addressDraft.isDefault
          ? current.map((address) => ({ ...address, isDefault: false }))
          : current
        ).filter((address) => address.id !== saved.id).concat(saved),
      );
      setAddressModalOpen(false);
      setAddressError("");
      setToast(editingAddressId ? "Address updated." : "Address added.");
    } catch (error) {
      setAddressError(error.message);
    } finally {
      setIsSavingAddress(false);
    }
  };

  const deleteAddress = async (addressId) => {
    if (!window.confirm("Delete this saved address?")) return;
    setLoadError("");
    try {
      await apiRequest(`/auth/addresses/${addressId}/`, { method: "DELETE" });
      setAddresses((current) => current.filter((address) => address.id !== addressId));
      setToast("Address deleted.");
    } catch (error) {
      setLoadError(error.message);
    }
  };

  const setDefaultAddress = async (addressId) => {
    setLoadError("");
    try {
      const response = await apiRequest(`/auth/addresses/${addressId}/`, {
        method: "PATCH",
        body: { is_default: true },
      });
      const saved = mapAddressResponse(response);
      setAddresses((current) =>
        current.map((address) => ({
          ...address,
          isDefault: address.id === addressId,
        })).map((address) => address.id === addressId ? saved : address),
      );
      setToast("Default address updated.");
    } catch (error) {
      setLoadError(error.message);
    }
  };

  return (
    <main className="w-full flex-1 overflow-hidden bg-[linear-gradient(135deg,#fffaf3_0%,#f8ead9_100%)] text-[#21170f]">
      {toast && (
        <div role="status" className="fixed right-5 top-24 z-[1100] rounded-full border border-[#e0c79f] bg-[#fffaf2] px-4 py-3 text-[12px] font-bold text-[#704316] shadow-lg">
          {toast}
        </div>
      )}
      {loadError && (
        <p role="alert" className="mx-auto mt-5 w-[calc(100%-2rem)] max-w-[1216px] rounded-xl border border-[#e7bdb2] bg-[#fff0eb] p-4 text-[13px] font-semibold text-[#9a3f35]">
          {loadError}
        </p>
      )}

      <div className="mx-auto grid w-full max-w-[1280px] gap-5 px-4 py-7 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] lg:px-8">
        <AccountSidebar
          activeItem="My Profile"
          avatar={profileImageUrl}
          showDefaultAvatar={false}
        />

        <section className="min-w-0">
          {isLoading && (
            <p role="status" className="mb-4 text-[13px] font-semibold text-[#604a36]">
              Loading your account information...
            </p>
          )}
          <header className="flex items-center gap-4">
            <div className="relative shrink-0">
              {profileImageUrl ? (
                <img
                  src={profileImageUrl}
                  alt={`${personal.fullName || user?.full_name || "Your"} profile`}
                  className="h-[108px] w-[108px] rounded-full border-[5px] border-[#f4dec0] object-cover object-center shadow-md sm:h-[118px] sm:w-[118px]"
                />
              ) : (
                <span
                  aria-label="No profile picture"
                  className="grid h-[108px] w-[108px] place-items-center rounded-full border-[5px] border-[#f4dec0] bg-[#fff1df] text-[#704316] shadow-md sm:h-[118px] sm:w-[118px]"
                >
                  <UserRound size={42} aria-hidden="true" />
                </span>
              )}
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                aria-label="Upload profile picture"
                className="absolute bottom-1 right-1 grid h-9 w-9 place-items-center rounded-full border-2 border-white bg-[#704316] text-white"
              >
                <Camera size={18} aria-hidden="true" />
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleProfileImage}
                className="hidden"
              />
            </div>
            <div>
              <h1 className="font-display text-[34px] font-bold leading-tight text-[#302319] sm:text-[42px]">
                My Profile
              </h1>
              <p className="mt-1 max-w-[540px] text-[12px] leading-relaxed text-[#604a36] sm:text-[15px]">
                Manage your personal information, style preferences, and account settings.
              </p>
              {profileImageError && (
                <p role="alert" className="mt-1 text-[11px] font-bold text-[#9a3f35]">
                  {profileImageError}
                </p>
              )}
            </div>
          </header>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <form onSubmit={savePersonal} className="rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)]">
              <div className="flex items-center justify-between gap-3 border-b border-[#eee3d5] pb-4">
                <h2 className="flex items-center gap-2 font-display text-[21px] font-bold text-[#302319]">
                  <UserRound size={22} className="text-[#704316]" aria-hidden="true" />
                  Personal Information
                </h2>
                {!personalEditing ? (
                  <button type="button" onClick={() => { setPersonalDraft(personal); setPersonalEditing(true); }} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#b98a57] px-4 text-[12px] font-bold text-[#704316]">
                    <Edit3 size={15} /> Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button type="submit" disabled={isSavingPersonal || isLoading} className="min-h-9 rounded-full bg-[#704316] px-3 text-[12px] font-bold text-white disabled:opacity-60">{isSavingPersonal ? "Saving..." : "Save"}</button>
                    <button type="button" onClick={() => { setPersonalDraft(personal); setPersonalEditing(false); }} className="min-h-9 rounded-full border border-[#b98a57] px-3 text-[12px] font-bold text-[#704316]">Cancel</button>
                  </div>
                )}
              </div>
              <div className="mt-4 grid gap-3">
                <Field icon={UserRound} label="Full Name" name="fullName" value={personalEditing ? personalDraft.fullName : personal.fullName} editing={personalEditing} onChange={(event) => setPersonalDraft((current) => ({ ...current, fullName: event.target.value }))} />
                <Field icon={Mail} label="Email Address" name="email" type="email" value={personalEditing ? personalDraft.email : personal.email} editing={personalEditing} onChange={(event) => setPersonalDraft((current) => ({ ...current, email: event.target.value }))} />
                <Field icon={Phone} label="Phone Number" name="phone" value={personalEditing ? personalDraft.phone : personal.phone} editing={personalEditing} onChange={(event) => setPersonalDraft((current) => ({ ...current, phone: event.target.value }))} />
                <Field icon={CalendarDays} label="Date of Birth" name="dateOfBirth" type="date" required={false} value={personalEditing ? personalDraft.dateOfBirth : personal.dateOfBirth} editing={personalEditing} onChange={(event) => setPersonalDraft((current) => ({ ...current, dateOfBirth: event.target.value }))} />
                {personalEditing ? (
                  <label className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-2">
                    <UserRound size={18} className="text-[#704316]" />
                    <span className="text-[12px] font-extrabold">Gender</span>
                    <select value={personalDraft.gender} onChange={(event) => setPersonalDraft((current) => ({ ...current, gender: event.target.value }))} className="col-start-2 h-11 rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold">
                      <option value="">Not set</option><option>Male</option><option>Female</option><option>Other</option>
                    </select>
                  </label>
                ) : (
                  <Field icon={UserRound} label="Gender" name="gender" value={personal.gender} editing={false} onChange={() => {}} />
                )}
              </div>
            </form>

            <form onSubmit={saveStyle} className="rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)]">
              <div className="flex items-center justify-between gap-3 border-b border-[#eee3d5] pb-4">
                <h2 className="flex items-center gap-2 font-display text-[21px] font-bold text-[#302319]">
                  <Shirt size={22} className="text-[#704316]" aria-hidden="true" />
                  My Style Profile
                </h2>
                {!styleEditing ? (
                  <button type="button" onClick={() => { setStyleDraft(styleProfile); setStyleEditing(true); }} className="inline-flex min-h-9 items-center gap-2 rounded-full border border-[#b98a57] px-4 text-[12px] font-bold text-[#704316]">
                    <Edit3 size={15} /> Edit
                  </button>
                ) : (
                  <div className="flex gap-2">
                    <button type="submit" disabled={isSavingStyle || isLoading} className="min-h-9 rounded-full bg-[#704316] px-3 text-[12px] font-bold text-white disabled:opacity-60">{isSavingStyle ? "Saving..." : "Save"}</button>
                    <button type="button" onClick={() => { setStyleDraft(styleProfile); setStyleEditing(false); }} className="min-h-9 rounded-full border border-[#b98a57] px-3 text-[12px] font-bold text-[#704316]">Cancel</button>
                  </div>
                )}
              </div>
              <div className="mt-4 grid gap-3">
                <SelectField icon={UserRound} label="Body Type" name="bodyType" value={styleEditing ? styleDraft.bodyType : styleProfile.bodyType} options={["Athletic", "Slim", "Average", "Curvy", "Plus"]} editing={styleEditing} onChange={(event) => setStyleDraft((current) => ({ ...current, bodyType: event.target.value }))} />
                <SelectField icon={Palette} label="Style Preference" name="stylePreference" value={styleEditing ? styleDraft.stylePreference : styleProfile.stylePreference} options={["Casual, Smart, Modern", "Casual", "Formal", "Streetwear", "Minimal"]} editing={styleEditing} onChange={(event) => setStyleDraft((current) => ({ ...current, stylePreference: event.target.value }))} />
                <SelectField icon={Shirt} label="Size (Top)" name="topSize" value={styleEditing ? styleDraft.topSize : styleProfile.topSize} options={["XS", "S", "M", "L", "XL", "XXL"]} editing={styleEditing} onChange={(event) => setStyleDraft((current) => ({ ...current, topSize: event.target.value }))} />
                <SelectField icon={Ruler} label="Size (Bottom)" name="bottomSize" value={styleEditing ? styleDraft.bottomSize : styleProfile.bottomSize} options={["XS", "S", "M", "L", "XL", "XXL"]} editing={styleEditing} onChange={(event) => setStyleDraft((current) => ({ ...current, bottomSize: event.target.value }))} />
                <div className="grid grid-cols-[28px_minmax(0,1fr)] items-center gap-2">
                  <Palette size={18} className="text-[#704316]" />
                  <span className="text-[12px] font-extrabold">Color Preference</span>
                  <div className="col-start-2 flex flex-wrap items-center gap-2">
                    {(styleEditing ? styleDraft.colors : styleProfile.colors).map(
                      (color, index) =>
                        styleEditing ? (
                          <button
                            key={`${color}-${index}`}
                            type="button"
                            onClick={() => removeColorPreference(index)}
                            aria-label={`Remove color ${color}, ${index + 1}`}
                            title={`Remove ${color}`}
                            style={{ backgroundColor: color }}
                            className="h-8 w-8 rounded-full border-2 border-white shadow-[0_0_0_1px_#d8c7b2] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#704316]"
                          />
                        ) : (
                          <span
                            key={`${color}-${index}`}
                            aria-label={`Color ${color}`}
                            style={{ backgroundColor: color }}
                            className="h-8 w-8 rounded-full border-2 border-white shadow-[0_0_0_1px_#d8c7b2]"
                          />
                        ),
                    )}
                    {styleEditing &&
                      styleDraft.colors.length < MAX_COLOR_PREFERENCES && (
                        <label className="relative grid h-8 w-8 cursor-pointer place-items-center rounded-full border border-[#704316] text-[#704316] focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#704316]">
                          <Plus size={16} aria-hidden="true" />
                          <input
                            ref={colorInputRef}
                            type="color"
                            value={colorPickerValue}
                            aria-label="Choose a custom color"
                            onChange={(event) => {
                              const color = event.target.value.toLowerCase();
                              setColorPickerValue(color);
                              addColorPreference(color);
                            }}
                            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          />
                        </label>
                      )}
                  </div>
                  {styleEditing &&
                    styleDraft.colors.length >= MAX_COLOR_PREFERENCES && (
                      <p className="col-start-2 text-[11px] font-semibold text-[#704316]">
                        Maximum of 4 color preferences reached.
                      </p>
                    )}
                  {styleEditing && colorPreferenceMessage && (
                    <p
                      role="status"
                      className="col-start-2 text-[11px] font-semibold text-[#9a3f35]"
                    >
                      {colorPreferenceMessage}
                    </p>
                  )}
                </div>
              </div>
            </form>
          </div>

          <section className="mt-5 rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)]">
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-[21px] font-bold text-[#302319]">
                <Home size={22} className="text-[#704316]" />
                Saved Addresses
              </h2>
              <button type="button" onClick={openAddAddress} disabled={isLoading} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#b98a57] px-4 text-[12px] font-bold text-[#704316] disabled:opacity-60">
                <Plus size={16} /> Add New Address
              </button>
            </div>
            <div className="mt-4 grid gap-3">
              {isLoading ? (
                <p role="status" className="rounded-xl border border-[#eadbc8] p-5 text-center text-sm text-[#604a36]">Loading saved addresses...</p>
              ) : addresses.length === 0 ? (
                <p className="rounded-xl border border-[#eadbc8] p-5 text-center text-sm text-[#604a36]">No saved addresses.</p>
              ) : addresses.map((address) => (
                <article key={address.id} className="grid gap-3 rounded-[14px] border border-[#eadbc8] bg-[#fffaf6] p-4 sm:grid-cols-[44px_minmax(0,1fr)_auto] sm:items-center">
                  <span className="grid h-[44px] w-[44px] place-items-center rounded-[12px] bg-[#fff1df] text-[#704316]"><Home size={22} /></span>
                  <div className="min-w-0">
                    {address.isDefault && <span className="inline-flex rounded-full bg-[#704316] px-2 py-1 text-[10px] font-bold text-white">Default</span>}
                    <p className="mt-1 text-[14px] font-extrabold text-[#302319]">{address.label}</p>
                    <p className="mt-1 text-[12px] leading-relaxed text-[#604a36]">{address.fullAddress}, {address.city}, {address.province} {address.postalCode}</p>
                    {!address.isDefault && <button type="button" onClick={() => setDefaultAddress(address.id)} className="mt-2 text-[11px] font-bold text-[#704316] underline">Set as default</button>}
                  </div>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => openEditAddress(address)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#d6b98f] px-3 text-[12px] font-bold text-[#704316]"><Edit3 size={14} /> Edit</button>
                    <button type="button" onClick={() => deleteAddress(address.id)} className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#dfb6a8] px-3 text-[12px] font-bold text-[#a04a38]"><Trash2 size={14} /> Delete</button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </section>
      </div>

      {addressModalOpen && (
        <div className="fixed inset-0 z-[1200] grid place-items-center bg-[rgba(31,20,12,.58)] p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setAddressModalOpen(false); }}>
          <form onSubmit={saveAddress} className="max-h-[calc(100dvh-32px)] w-full max-w-[520px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[24px] font-bold text-[#302319]">{editingAddressId ? "Edit Address" : "Add New Address"}</h2>
              <button type="button" onClick={() => setAddressModalOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8]"><X size={18} /></button>
            </div>
            {addressError && <p role="alert" className="mt-3 rounded-lg bg-[#fff0eb] px-3 py-2 text-[12px] font-bold text-[#9a3f35]">{addressError}</p>}
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                ["label", "Address Label", "text"],
                ["fullAddress", "Full Address", "text"],
                ["city", "City", "text"],
                ["province", "Province", "text"],
                ["postalCode", "Postal Code", "text"],
              ].map(([name, label, type]) => (
                <label key={name} className={`text-[12px] font-extrabold text-[#302319] ${name === "fullAddress" ? "sm:col-span-2" : ""}`}>
                  {label}
                  <input type={type} value={addressDraft[name]} onChange={(event) => setAddressDraft((current) => ({ ...current, [name]: event.target.value }))} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]" />
                </label>
              ))}
              <label className="flex items-center gap-2 text-[12px] font-bold text-[#302319] sm:col-span-2">
                <input type="checkbox" checked={addressDraft.isDefault} onChange={(event) => setAddressDraft((current) => ({ ...current, isDefault: event.target.checked }))} />
                Set as default address
              </label>
            </div>
            <button type="submit" disabled={isSavingAddress} className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#704316] text-[14px] font-extrabold text-white disabled:opacity-60">
              <Check size={18} /> {isSavingAddress ? "Saving..." : editingAddressId ? "Save Address" : "Add Address"}
            </button>
          </form>
        </div>
      )}

      {imageForCrop && (
        <div className="fixed inset-0 z-[1200] grid place-items-center bg-[rgba(31,20,12,.62)] p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-crop-title"
            className="w-full max-w-[520px] rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="profile-crop-title" className="font-display text-[22px] font-bold text-[#302319]">
                Adjust Profile Picture
              </h2>
              <button
                type="button"
                onClick={() => setImageForCrop("")}
                aria-label="Cancel image crop"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8]"
              >
                <X size={18} />
              </button>
            </div>
            <div className="relative mt-4 h-[280px] overflow-hidden rounded-xl bg-[#2b2118] sm:h-[340px]">
              <Cropper
                image={imageForCrop}
                crop={crop}
                zoom={zoom}
                aspect={1}
                cropShape="round"
                showGrid={false}
                onCropChange={setCrop}
                onZoomChange={setZoom}
                onCropComplete={(_area, croppedArea) => setCroppedAreaPixels(croppedArea)}
              />
            </div>
            <label className="mt-4 block text-[12px] font-bold text-[#604a36]">
              Zoom
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={(event) => setZoom(Number(event.target.value))}
                className="mt-2 w-full accent-[#704316]"
              />
            </label>
            {profileImageError && (
              <p role="alert" className="mt-2 text-[12px] font-semibold text-[#9a3f35]">
                {profileImageError}
              </p>
            )}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => setImageForCrop("")}
                disabled={isSavingAvatar}
                className="min-h-11 rounded-full border border-[#b98a57] px-5 text-[12px] font-bold text-[#704316]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={saveCroppedAvatar}
                disabled={isSavingAvatar || !croppedAreaPixels}
                className="min-h-11 rounded-full bg-[#704316] px-5 text-[12px] font-bold text-white disabled:opacity-60"
              >
                {isSavingAvatar ? "Uploading..." : "Save Picture"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

function ProfilePage() {
  const { user } = useAuth();
  return <ProfilePageContent key={user?.id ?? "anonymous"} />;
}

export default ProfilePage;
