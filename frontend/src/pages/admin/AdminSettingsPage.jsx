import { useEffect, useRef, useState } from "react";
import {
  Coins,
  Globe2,
  Mail,
  Monitor,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Shirt,
  Sparkles,
  Truck,
  UserRoundPlus,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import {
  DemoNote,
  IntegrationsSettings,
  NotificationsSettings,
  PaymentsSettings,
  primaryButtonClass,
  SecuritySettings,
  SettingsCard,
  SettingsField,
  SettingsToggle,
  ShippingSettings,
  StoreSettings,
  UsersSettings,
} from "../../components/admin/settings/AdminSettingsSections.jsx";
import storeLogo from "../../assets/images/logo/logo.webp";
import {
  ADMIN_SETTINGS_STORAGE_KEY,
  cloneSettings,
  defaultAdminSettings,
  readAdminSettings,
} from "../../data/adminSettingsDefaults.js";

const settingsSections = [
  { id: "general", label: "General", icon: Settings },
  { id: "store", label: "Store", icon: Shirt },
  { id: "payments", label: "Payments", icon: Coins },
  { id: "shipping", label: "Shipping", icon: Truck },
  { id: "integrations", label: "AI & Integrations", icon: Sparkles },
  { id: "users", label: "Users & Roles", icon: UserRoundPlus },
  { id: "notifications", label: "Notifications", icon: Mail },
  { id: "security", label: "Security", icon: ShieldCheck },
];

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateSettings(settings) {
  const { general, store, payments, shipping, users } = settings;

  if (
    !general.storeName.trim() ||
    !emailPattern.test(general.storeEmail.trim()) ||
    !/^[+0-9()\-\s]{6,}$/.test(general.contactNumber.trim())
  ) {
    return "Enter a store name, valid email, and valid contact number in General settings.";
  }
  if (!store.name.trim() || !emailPattern.test(store.email.trim())) {
    return "Enter a store name and valid store email in Store settings.";
  }
  if (!/^[+0-9()\-\s]{6,}$/.test(store.phone.trim())) {
    return "Enter a valid store contact number.";
  }
  if (
    !store.address.trim() ||
    !store.country.trim() ||
    !store.city.trim() ||
    !store.postalCode.trim()
  ) {
    return "Complete the store address, country, city, and postal code.";
  }
  if (
    !Number.isInteger(Number(store.productsPerRow)) ||
    Number(store.productsPerRow) < 1 ||
    Number(store.productsPerRow) > 6
  ) {
    return "Products per row must be a whole number between 1 and 6.";
  }
  if (
    !Number.isInteger(Number(settings.integrations.recommendationCount)) ||
    Number(settings.integrations.recommendationCount) < 1 ||
    Number(settings.integrations.recommendationCount) > 12
  ) {
    return "Recommendation count must be a whole number between 1 and 12.";
  }
  if (
    payments.methods.some((method) => method.enabled) &&
    !payments.methods.some(
      (method) => method.id === payments.defaultMethod && method.enabled,
    )
  ) {
    return "Choose an enabled default payment method.";
  }
  if (
    shipping.zones.some(
      (zone) => !zone.name.trim() || zone.locations.length === 0,
    )
  ) {
    return "Each shipping zone needs a name and at least one location.";
  }
  if (
    shipping.methods.some(
      (method) =>
        !method.name.trim() ||
        !method.delivery.trim() ||
        [method.cost, method.threshold, method.minimum].some(
          (amount) => !Number.isFinite(Number(amount)) || Number(amount) < 0,
        ),
    )
  ) {
    return "Shipping methods need a name, delivery estimate, and non-negative amounts.";
  }
  if (
    shipping.packages.some(
      (item) =>
        !item.name.trim() ||
        [item.length, item.width, item.height, item.weight].some(
          (amount) => !Number.isFinite(Number(amount)) || Number(amount) < 0,
        ),
    )
  ) {
    return "Packages need a name and non-negative dimensions and weight.";
  }
  if (
    users.some((user) => !user.name.trim() || !emailPattern.test(user.email)) ||
    new Set(users.map((user) => user.email.trim().toLowerCase())).size !==
      users.length
  ) {
    return "Admin users must have names, valid unique email addresses, and valid roles.";
  }
  if (
    [...settings.notifications.admin, ...settings.notifications.customer].some(
      (template) =>
        template.enabled &&
        (!template.subject.trim() || !template.body.trim()),
    )
  ) {
    return "Enabled notification templates need both a subject and message.";
  }
  return "";
}

function GeneralSettings({ value, onChange, setMessage }) {
  const logoInputRef = useRef(null);
  const faviconInputRef = useRef(null);
  const update = (key, nextValue) =>
    onChange({ ...value, [key]: nextValue });

  const uploadImage = (event, kind) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const allowedTypes =
      kind === "favicon"
        ? ["image/jpeg", "image/png", "image/webp", "image/x-icon", "image/vnd.microsoft.icon"]
        : ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setMessage({
        type: "error",
        text:
          kind === "favicon"
            ? "Choose a JPG, PNG, WebP, or ICO favicon."
            : "Choose a JPG, PNG, or WebP logo.",
      });
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setMessage({ type: "error", text: "The selected image must be smaller than 5 MB." });
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setMessage({ type: "error", text: "The selected image could not be read." });
        return;
      }
      update(kind === "logo" ? "logoPreview" : "faviconPreview", reader.result);
      setMessage({
        type: "info",
        text: `${kind === "logo" ? "Logo" : "Favicon"} preview updated. Save changes to keep it in this browser.`,
      });
    };
    reader.onerror = () => {
      setMessage({ type: "error", text: "The selected image could not be read." });
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const updateQuickSetting = (key, nextValue) =>
    update(key, nextValue);
  const previewLogo = value.logoPreview === null ? storeLogo : value.logoPreview;
  const previewFavicon =
    value.faviconPreview === null ? "/favicon.svg" : value.faviconPreview;

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,.8fr)]">
      <div className="grid min-w-0 content-start gap-4">
        <SettingsCard
          title="General Settings"
          description="Store information and regional defaults."
          icon={Settings}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <SettingsField label="Store Name" value={value.storeName} onChange={(next) => update("storeName", next)} />
            <SettingsField label="Store Email" type="email" value={value.storeEmail} onChange={(next) => update("storeEmail", next)} />
            <SettingsField label="Contact Number" type="tel" value={value.contactNumber} onChange={(next) => update("contactNumber", next)} />
            <SettingsField label="Default Language" options={["English", "Urdu", "Arabic"]} value={value.language} onChange={(next) => update("language", next)} />
            <SettingsField label="Default Currency" options={["PKR (Rs.)", "USD ($)", "EUR (€)"]} value={value.currency} onChange={(next) => update("currency", next)} />
            <SettingsField label="Time Zone" options={["(PKT) Asia/Karachi", "(UTC) Europe/London", "(GST) Gulf Standard Time"]} value={value.timeZone} onChange={(next) => update("timeZone", next)} />
            <div className="sm:col-span-2">
              <SettingsField label="Store Description" textarea rows={4} value={value.description} onChange={(next) => update("description", next.slice(0, 250))} />
              <p className="mt-1 text-right text-[10px] font-semibold text-[#604f40]">{value.description.length} / 250</p>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard
          title="System Preferences"
          description="Choose the defaults used in the admin experience."
          icon={Monitor}
        >
          <div className="grid gap-3 sm:grid-cols-3">
            <SettingsField label="Admin Items Per Page" options={["10", "20", "50"]} value={value.itemsPerPage} onChange={(next) => update("itemsPerPage", next)} />
            <SettingsField label="Date Format" options={["Nov 29, 2026", "29 Nov 2026", "2026-11-29"]} value={value.dateFormat} onChange={(next) => update("dateFormat", next)} />
            <SettingsField label="Session Timeout" options={["1 Hour", "6 Hours", "12 Hours", "24 Hours"]} value={value.sessionTimeout} onChange={(next) => update("sessionTimeout", next)} />
          </div>
        </SettingsCard>
      </div>

      <div className="grid min-w-0 content-start gap-4">
        <SettingsCard title="Store Logo & Branding" description="Image previews are saved in this browser only." icon={Globe2}>
          <div className="flex items-center gap-3">
            <div className="grid h-[76px] w-[76px] shrink-0 place-items-center overflow-hidden rounded-[12px] border border-[#eadbc7] bg-[#241a11]">
              {previewLogo ? (
                <img src={previewLogo} alt="Store logo preview" className="h-full w-full object-contain" />
              ) : (
                <Shirt size={36} className="text-[#e9a62d]" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[12px] font-extrabold text-[#302319]">Store Logo</p>
              <p className="mt-1 text-[10px] text-[#604f40]">JPG, PNG, WebP · up to 5 MB</p>
              <input ref={logoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => uploadImage(event, "logo")} className="hidden" />
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => logoInputRef.current?.click()} className="rounded-full border border-[#cba775] px-3 py-2 text-[10px] font-extrabold text-[#704316]">Upload Logo</button>
                <button type="button" onClick={() => update("logoPreview", "")} className="rounded-full border border-[#dfb3a6] px-3 py-2 text-[10px] font-extrabold text-[#a24737]">Remove</button>
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#eee5d7] pt-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-[10px] border border-[#eadbc7] bg-white">
                {previewFavicon ? <img src={previewFavicon} alt="Favicon preview" className="h-full w-full object-contain" /> : <Settings size={20} className="text-[#704316]" />}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-extrabold text-[#302319]">Favicon</p>
                <p className="mt-1 text-[10px] text-[#604f40]">JPG, PNG, WebP, ICO · up to 5 MB</p>
              </div>
            </div>
            <div className="flex shrink-0 gap-2">
              <input ref={faviconInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/x-icon" onChange={(event) => uploadImage(event, "favicon")} className="hidden" />
              <button type="button" onClick={() => faviconInputRef.current?.click()} className="rounded-full border border-[#cba775] px-3 py-2 text-[10px] font-extrabold text-[#704316]">Upload</button>
              <button type="button" onClick={() => update("faviconPreview", "")} aria-label="Remove favicon" className="grid h-8 w-8 place-items-center rounded-full text-[#a24737] hover:bg-[#f8e8df]"><span aria-hidden="true">×</span></button>
            </div>
          </div>
        </SettingsCard>

        <SettingsCard title="Quick Settings" description="Frontend preferences for store and AI behavior." icon={Sparkles}>
          <SettingsToggle checked={value.maintenance} onChange={(next) => updateQuickSetting("maintenance", next)} label="Maintenance Mode" description="Preference only; storefront enforcement needs backend support." />
          <SettingsToggle checked={value.registrations} onChange={(next) => updateQuickSetting("registrations", next)} label="Allow New Registrations" />
          <SettingsToggle checked={value.outOfStock} onChange={(next) => updateQuickSetting("outOfStock", next)} label="Show Out-of-Stock Products" />
          <SettingsToggle checked={value.aiStylist} onChange={(next) => updateQuickSetting("aiStylist", next)} label="Enable AI Stylist" description="Controls the saved frontend preference only." />
        </SettingsCard>
      </div>
      <div className="xl:col-span-2">
        <DemoNote>General settings are stored locally in this browser and are not sent to a server.</DemoNote>
      </div>
    </div>
  );
}

function AdminSettingsPage() {
  const { section } = useParams();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedSettings] = useState(readAdminSettings);
  const [settings, setSettings] = useState(loadedSettings.settings);
  const [savedSettings, setSavedSettings] = useState(loadedSettings.settings);
  const [message, setMessage] = useState(
    loadedSettings.error ? { type: "error", text: loadedSettings.error } : null,
  );
  const sectionId = section ?? "general";
  const activeSection = settingsSections.find((item) => item.id === sectionId);
  const isDirty = JSON.stringify(settings) !== JSON.stringify(savedSettings);

  useEffect(() => {
    if (!activeSection) {
      navigate("/admin/settings/general", { replace: true });
    }
  }, [activeSection, navigate]);

  useEffect(() => {
    if (!isDirty) return undefined;
    const warnBeforeLeaving = (event) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", warnBeforeLeaving);
    return () => window.removeEventListener("beforeunload", warnBeforeLeaving);
  }, [isDirty]);

  const updateSection = (key, nextValue) => {
    setSettings((current) => ({ ...current, [key]: nextValue }));
    setMessage(null);
  };

  const persistSettings = (nextSettings) => {
    const validationMessage = validateSettings(nextSettings);
    if (validationMessage) {
      setMessage({ type: "error", text: validationMessage });
      return false;
    }
    try {
      window.localStorage.setItem(
        ADMIN_SETTINGS_STORAGE_KEY,
        JSON.stringify(nextSettings),
      );
      const saved = cloneSettings(nextSettings);
      setSettings(saved);
      setSavedSettings(saved);
      setMessage({
        type: "success",
        text: "Settings saved in this browser. Backend services are not connected.",
      });
      return true;
    } catch {
      setMessage({
        type: "error",
        text: "Settings could not be saved to browser storage. No changes were reported as saved.",
      });
      return false;
    }
  };

  const saveChanges = () => {
    persistSettings(settings);
  };

  const sectionKeys =
    sectionId === "users" ? ["users", "permissions"] : [sectionId];

  const cancelSectionChanges = () => {
    setSettings((current) => {
      const next = { ...current };
      sectionKeys.forEach((key) => {
        next[key] = cloneSettings(savedSettings[key]);
      });
      return next;
    });
    setMessage({ type: "info", text: "Unsaved changes for this section were discarded." });
  };

  const resetSection = () => {
    const label = activeSection?.label ?? "this section";
    if (!window.confirm(`Restore ${label} defaults? Save Changes to persist the reset.`)) {
      return;
    }
    setSettings((current) => {
      const next = { ...current };
      sectionKeys.forEach((key) => {
        next[key] = cloneSettings(defaultAdminSettings[key]);
      });
      return next;
    });
    setMessage({ type: "info", text: `${label} defaults restored in the unsaved draft.` });
  };

  const currentSection = activeSection?.id ?? "general";

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Settings"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Settings"
          subtitle="Manage your store, system, and AI configuration settings."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          <nav aria-label="Admin settings sections" className="flex gap-2 overflow-x-auto pb-2">
            {settingsSections.map(({ id, label, icon: Icon }) => {
              const active = currentSection === id;
              return (
                <Link
                  key={id}
                  to={`/admin/settings/${id}`}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[9px] px-4 text-[11px] font-extrabold sm:text-[12px] ${
                    active
                      ? "bg-[linear-gradient(90deg,#b88531,#704316)] text-white"
                      : "border border-[#eee5d7] bg-[#fffaf4] text-[#604f40] hover:bg-[#fff3df]"
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
          </nav>

          {message && (
            <div
              role={message.type === "error" ? "alert" : "status"}
              className={`mt-3 flex items-start justify-between gap-3 rounded-[10px] border px-4 py-3 text-[11px] font-bold ${
                message.type === "error"
                  ? "border-[#dfb3a6] bg-[#f8e8df] text-[#8a3d2e]"
                  : message.type === "success"
                    ? "border-[#c9d8bd] bg-[#edf4e9] text-[#486a37]"
                    : "border-[#dfc89e] bg-[#fff3dc] text-[#704316]"
              }`}
            >
              <span>{message.text}</span>
              <button type="button" onClick={() => setMessage(null)} className="shrink-0 underline">Dismiss</button>
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-[22px] font-bold text-[#302319]">{activeSection?.label ?? "General"}</h2>
              <p className="mt-0.5 text-[11px] text-[#604f40]">
                {isDirty ? "Unsaved changes — save before leaving this page." : "Settings are saved locally in this browser."}
              </p>
            </div>
            {isDirty && <span className="rounded-full bg-[#fff0d6] px-3 py-1 text-[10px] font-extrabold text-[#704316]">Unsaved changes</span>}
          </div>

          <div className="mt-4">
            {currentSection === "general" && (
              <GeneralSettings
                value={settings.general}
                onChange={(next) => updateSection("general", next)}
                setMessage={setMessage}
              />
            )}
            {currentSection === "store" && (
              <StoreSettings
                value={settings.store}
                onChange={(next) => updateSection("store", next)}
              />
            )}
            {currentSection === "payments" && (
              <PaymentsSettings
                value={settings.payments}
                onChange={(next) => updateSection("payments", next)}
              />
            )}
            {currentSection === "shipping" && (
              <ShippingSettings
                value={settings.shipping}
                onChange={(next) => updateSection("shipping", next)}
              />
            )}
            {currentSection === "integrations" && (
              <IntegrationsSettings
                value={settings.integrations}
                onChange={(next) => updateSection("integrations", next)}
              />
            )}
            {currentSection === "users" && (
              <UsersSettings
                users={settings.users}
                onUsersChange={(next) => updateSection("users", next)}
                permissions={settings.permissions}
                onPermissionsChange={(next) => updateSection("permissions", next)}
              />
            )}
            {currentSection === "notifications" && (
              <NotificationsSettings
                value={settings.notifications}
                onChange={(next) => updateSection("notifications", next)}
              />
            )}
            {currentSection === "security" && (
              <SecuritySettings
                value={settings.security}
                onChange={(next) => updateSection("security", next)}
              />
            )}
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 border-t border-[#eadfce] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={cancelSectionChanges}
                disabled={!isDirty}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#704316] px-5 text-[11px] font-extrabold text-[#704316] disabled:cursor-not-allowed disabled:opacity-45"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={resetSection}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-[#cba775] px-5 text-[11px] font-extrabold text-[#704316] hover:bg-[#fff1d9]"
              >
                <RotateCcw size={15} aria-hidden="true" /> Reset Section
              </button>
            </div>
            <button type="button" onClick={saveChanges} className={primaryButtonClass}>
              <Save size={15} aria-hidden="true" /> Save Changes
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminSettingsPage;
