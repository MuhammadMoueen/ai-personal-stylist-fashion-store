import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  ExternalLink,
  KeyRound,
  Mail,
  Package,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  UserRound,
  Users,
  X,
} from "lucide-react";

const fieldClass =
  "mt-1 h-11 w-full min-w-0 rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold text-[#302319] outline-none focus:border-[#b88531] focus:ring-2 focus:ring-[#d4a83d]/20";
const textAreaClass =
  "mt-1 min-h-[96px] w-full resize-y rounded-[10px] border border-[#e5d5c1] bg-white px-3 py-2.5 text-[13px] leading-relaxed text-[#302319] outline-none focus:border-[#b88531] focus:ring-2 focus:ring-[#d4a83d]/20";
const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#cba775] px-4 text-[11px] font-extrabold text-[#704316] transition-colors hover:bg-[#fff1d9] disabled:cursor-not-allowed disabled:opacity-50";
const primaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[11px] font-extrabold text-white transition-colors hover:bg-[#593719] disabled:cursor-not-allowed disabled:opacity-50";

export function SettingsCard({ title, description, icon: Icon, children, className = "" }) {
  return (
    <section className={`min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)] sm:p-5 ${className}`}>
      {(title || Icon) && (
        <div className="mb-4 flex items-start gap-2.5">
          {Icon && (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
              <Icon size={18} aria-hidden="true" />
            </span>
          )}
          <div className="min-w-0">
            {title && <h2 className="font-display text-[17px] font-bold text-[#302319]">{title}</h2>}
            {description && <p className="mt-0.5 text-[11px] leading-relaxed text-[#604f40]">{description}</p>}
          </div>
        </div>
      )}
      {children}
    </section>
  );
}

export function SettingsField({
  label,
  value,
  onChange,
  type = "text",
  options,
  textarea = false,
  placeholder,
  min,
  max,
  step,
  disabled = false,
  rows = 4,
  hint,
}) {
  return (
    <label className="block min-w-0 text-[11px] font-extrabold text-[#302319]">
      {label}
      {options ? (
        <span className="mt-1 flex h-11 min-w-0 items-center rounded-[10px] border border-[#e5d5c1] bg-white px-3">
          <select
            aria-label={label}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            disabled={disabled}
            className="min-w-0 flex-1 bg-transparent text-[12px] font-semibold outline-none disabled:cursor-not-allowed disabled:opacity-60"
          >
            {options.map((option) => (
              <option key={option.value ?? option} value={option.value ?? option}>
                {option.label ?? option}
              </option>
            ))}
          </select>
          <ChevronDown size={15} aria-hidden="true" />
        </span>
      ) : textarea ? (
        <textarea
          aria-label={label}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          rows={rows}
          disabled={disabled}
          className={`${textAreaClass} disabled:cursor-not-allowed disabled:opacity-60`}
        />
      ) : (
        <input
          aria-label={label}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          className={`${fieldClass} disabled:cursor-not-allowed disabled:opacity-60`}
        />
      )}
      {hint && <span className="mt-1 block text-[10px] font-medium leading-relaxed text-[#796754]">{hint}</span>}
    </label>
  );
}

export function SettingsToggle({ checked, onChange, label, description, disabled = false }) {
  return (
    <div className="flex min-w-0 items-center gap-3 border-b border-[#f1e8da] py-3 last:border-0">
      <div className="min-w-0 flex-1">
        <p className="text-[12px] font-extrabold text-[#302319]">{label}</p>
        {description && <p className="mt-0.5 text-[10px] leading-relaxed text-[#604f40]">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative h-[25px] w-[46px] shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${checked ? "bg-[#704316]" : "bg-[#d7d1c8]"}`}
      >
        <span className={`absolute top-[3px] h-[19px] w-[19px] rounded-full bg-white shadow-sm transition-transform ${checked ? "translate-x-[24px]" : "translate-x-[3px]"}`} />
      </button>
    </div>
  );
}

export function DemoNote({ children, tone = "info" }) {
  const styles =
    tone === "warning"
      ? "border-[#ead1b0] bg-[#fff3df] text-[#704316]"
      : "border-[#e5d8c6] bg-[#f7f1e8] text-[#604f40]";
  return (
    <p className={`flex items-start gap-2 rounded-[10px] border px-3 py-2.5 text-[11px] leading-relaxed ${styles}`}>
      <AlertCircle size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <span>{children}</span>
    </p>
  );
}

export function SettingsDialog({ title, onClose, children, width = "max-w-[520px]" }) {
  useEffect(() => {
    const closeOnEscape = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[140] grid place-items-center overflow-y-auto bg-[rgba(31,20,12,.58)] p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`my-auto max-h-[calc(100dvh-1.5rem)] w-full ${width} overflow-y-auto rounded-[18px] border border-[#eadbc8] bg-[#fffaf4] p-4 shadow-[0_20px_60px_rgba(31,20,12,.24)] sm:max-h-[calc(100dvh-2.5rem)] sm:p-6`}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-[19px] font-bold text-[#302319]">{title}</h2>
          <button type="button" onClick={onClose} aria-label={`Close ${title}`} className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[#604f40] hover:bg-[#f4e8d8]">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {children}
      </section>
    </div>
  );
}

function StoreSettings({ value, onChange }) {
  const update = (key, nextValue) => onChange({ ...value, [key]: nextValue });
  const updateNested = (group, key, nextValue) =>
    onChange({ ...value, [group]: { ...value[group], [key]: nextValue } });

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <SettingsCard title="Store Details" description="Store identity and contact information." icon={Package}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField label="Store Name" value={value.name ?? "AI Fashion"} onChange={(next) => update("name", next)} />
          <SettingsField label="Store Email" type="email" value={value.email ?? "support@aifashion.com"} onChange={(next) => update("email", next)} />
          <SettingsField label="Contact Number" type="tel" value={value.phone ?? "+92 321 4776717"} onChange={(next) => update("phone", next)} />
          <SettingsField label="Country" value={value.country} onChange={(next) => update("country", next)} />
          <SettingsField label="City" value={value.city} onChange={(next) => update("city", next)} />
          <SettingsField label="Postal Code" value={value.postalCode} onChange={(next) => update("postalCode", next)} />
          <SettingsField label="Store Address" value={value.address} onChange={(next) => update("address", next)} />
          <SettingsField label="Currency" options={["PKR (Rs.)", "USD ($)", "EUR (€)"]} value={value.currency ?? "PKR (Rs.)"} onChange={(next) => update("currency", next)} />
          <SettingsField label="Time Zone" options={["(PKT) Asia/Karachi", "(UTC) Europe/London", "(GST) Gulf Standard Time"]} value={value.timeZone ?? "(PKT) Asia/Karachi"} onChange={(next) => update("timeZone", next)} />
          <SettingsField label="Store Status" options={["Active", "Maintenance"]} value={value.status} onChange={(next) => update("status", next)} />
        </div>
      </SettingsCard>

      <SettingsCard title="Store Preferences" description="Choose storefront defaults and product display behavior." icon={ShieldCheck}>
        <SettingsToggle checked={value.allowAccounts} onChange={(next) => update("allowAccounts", next)} label="Customer accounts" description="Allow customers to create and use accounts." />
        <SettingsToggle checked={value.guestCheckout} onChange={(next) => update("guestCheckout", next)} label="Guest checkout" description="Allow checkout without creating an account." />
        <SettingsToggle checked={value.showProductStock} onChange={(next) => update("showProductStock", next)} label="Show product stock" description="Display stock availability on product pages." />
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <SettingsField label="Default Order Status" options={["Pending", "Processing", "On Hold"]} value={value.defaultOrderStatus} onChange={(next) => update("defaultOrderStatus", next)} />
          <SettingsField label="Products per Row" type="number" min="1" max="6" value={value.productsPerRow} onChange={(next) => update("productsPerRow", next)} />
        </div>
      </SettingsCard>

      <SettingsCard title="Checkout Preferences" description="Set the information and confirmations requested at checkout." icon={Check}>
        <SettingsToggle checked={value.checkout.requirePhone} onChange={(next) => updateNested("checkout", "requirePhone", next)} label="Require customer phone number" />
        <SettingsToggle checked={value.checkout.billingAddress} onChange={(next) => updateNested("checkout", "billingAddress", next)} label="Require billing address" />
        <SettingsToggle checked={value.checkout.shippingAddress} onChange={(next) => updateNested("checkout", "shippingAddress", next)} label="Require shipping address" />
        <SettingsToggle checked={value.checkout.confirmationEmail} onChange={(next) => updateNested("checkout", "confirmationEmail", next)} label="Order confirmation preference" description="Preference only; sending email requires backend integration." />
        <SettingsToggle checked={value.checkout.termsAcknowledgement} onChange={(next) => updateNested("checkout", "termsAcknowledgement", next)} label="Require terms acknowledgement" />
      </SettingsCard>

      <SettingsCard title="Store Policies" description="Edit policy copy shown to customers. These drafts are stored in this browser." icon={Package} className="xl:row-span-2">
        <div className="grid gap-3">
          {[
            ["refund", "Refund Policy"],
            ["privacy", "Privacy Policy"],
            ["terms", "Terms & Conditions"],
            ["shipping", "Shipping Policy"],
          ].map(([key, label]) => (
            <div key={key}>
              <SettingsField label={label} textarea rows={3} value={value.policies[key]} onChange={(next) => updateNested("policies", key, next)} />
              <p className="mt-1 text-right text-[10px] text-[#796754]">{value.policies[key].length} characters</p>
            </div>
          ))}
        </div>
      </SettingsCard>
    </div>
  );
}

function PaymentsSettings({ value, onChange }) {
  const [expandedMethod, setExpandedMethod] = useState("");
  const methods = value.methods.filter((method) => method.id !== "safepay");
  const selectedMethod = methods.find(
    (method) => method.id === value.defaultMethod && method.enabled,
  );
  const defaultMethod =
    selectedMethod?.id ?? methods.find((method) => method.enabled)?.id ?? "";
  const update = (key, nextValue) =>
    onChange({ ...value, methods, [key]: nextValue });
  const updateMethod = (id, patch) => {
    const updatedMethods = methods.map((method) =>
      method.id === id ? { ...method, ...patch } : method,
    );
    const selected = updatedMethods.find((method) => method.id === defaultMethod);
    onChange({
      ...value,
      methods: updatedMethods,
      defaultMethod:
        selected?.enabled ? defaultMethod : updatedMethods.find((method) => method.enabled)?.id ?? "",
    });
  };

  return (
    <div className="grid min-w-0 gap-4">
      <SettingsCard title="Payment Preferences" description="Frontend preferences only. No payment is processed or gateway connected here." icon={ShieldCheck}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField
            label="Default Payment Method"
            options={methods.filter((method) => method.enabled).map((method) => ({ value: method.id, label: method.name }))}
            value={defaultMethod}
            onChange={(next) => update("defaultMethod", next)}
            disabled={!methods.some((method) => method.enabled)}
          />
          <SettingsField label="Payment Currency Display" options={["Store currency", "PKR (Rs.)", "USD ($)", "EUR (€)"]} value={value.currencyDisplay} onChange={(next) => update("currencyDisplay", next)} />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <SettingsField label="Manual Payment Instructions" textarea value={value.instructions} onChange={(next) => update("instructions", next)} />
          <div>
            <SettingsToggle checked={value.confirmationRequired} onChange={(next) => update("confirmationRequired", next)} label="Require payment confirmation" description="A frontend preference; confirmation requires a connected backend." />
            <SettingsToggle checked={methods.find((method) => method.id === "cod")?.enabled ?? false} onChange={(next) => updateMethod("cod", { enabled: next })} label="Cash on Delivery available" />
          </div>
        </div>
      </SettingsCard>

      <div className="grid min-w-0 gap-3 xl:grid-cols-2">
        {methods.map((method) => (
          <section key={method.id} className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-[14px] font-extrabold text-[#302319]">{method.name}</h3>
                <p className="mt-1 text-[11px] leading-relaxed text-[#604f40]">{method.description}</p>
                <span className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-[9px] font-extrabold ${method.enabled ? "bg-[#edf4e9] text-[#486a37]" : "bg-[#f3eee7] text-[#796754]"}`}>
                  {method.enabled ? "Enabled · frontend preference" : "Disabled · not connected"}
                </span>
              </div>
              <SettingsToggle
                checked={method.enabled}
                onChange={(enabled) => updateMethod(method.id, { enabled })}
                label={`Enable ${method.name}`}
              />
            </div>
            <button type="button" onClick={() => setExpandedMethod(expandedMethod === method.id ? "" : method.id)} className={`${buttonClass} mt-3`}>
              {expandedMethod === method.id ? "Hide configuration" : "Configure"}
            </button>
            {expandedMethod === method.id && (
              <div className="mt-4 grid gap-3 border-t border-[#eee5d7] pt-4 sm:grid-cols-2">
                {method.id === "cod" || method.id === "bank" ? (
                  <SettingsField
                    label={`${method.name} Instructions`}
                    textarea
                    value={method.instructions ?? ""}
                    onChange={(next) => updateMethod(method.id, { instructions: next })}
                    hint="Instructions are saved as local frontend settings; no payment is collected."
                  />
                ) : (
                  <>
                    <SettingsField
                      label={`${method.name} account label`}
                      value={method.accountLabel ?? ""}
                      onChange={(next) => updateMethod(method.id, { accountLabel: next })}
                      placeholder="Optional display label"
                      hint="Use a non-secret label only; do not enter account credentials."
                    />
                    <SettingsField label="API secret" type="password" value="" onChange={() => {}} placeholder="Not configured" disabled hint="Secret credentials are not stored or displayed here." />
                  </>
                )}
                <DemoNote tone="warning">This provider is not connected. Gateway setup and credential storage require a secure backend integration.</DemoNote>
              </div>
            )}
          </section>
        ))}
      </div>
      <DemoNote tone="warning">Safepay Payment — Coming Soon. No online payment processing is available and no payment credentials are collected.</DemoNote>
    </div>
  );
}

function ShippingSettings({ value, onChange }) {
  const [zoneDraft, setZoneDraft] = useState(null);
  const [zoneToDelete, setZoneToDelete] = useState(null);
  const [formError, setFormError] = useState("");
  const update = (key, nextValue) => onChange({ ...value, [key]: nextValue });
  const updateMethod = (id, patch) =>
    update("methods", value.methods.map((method) => method.id === id ? { ...method, ...patch } : method));
  const updatePackage = (id, patch) =>
    update("packages", value.packages.map((item) => item.id === id ? { ...item, ...patch } : item));

  const saveZone = (event) => {
    event.preventDefault();
    const name = zoneDraft.name.trim();
    const locations = zoneDraft.locations
      .split(",")
      .map((location) => location.trim())
      .filter(Boolean);
    if (!name || locations.length === 0) {
      setFormError("Enter a zone name and at least one location.");
      return;
    }
    const nextZone = {
      id: zoneDraft.id || `zone-${Date.now()}`,
      name,
      locations,
    };
    update(
      "zones",
      zoneDraft.id
        ? value.zones.map((zone) => zone.id === zoneDraft.id ? nextZone : zone)
        : [...value.zones, nextZone],
    );
    setZoneDraft(null);
    setFormError("");
  };

  const addPackage = () => {
    const item = {
      id: `package-${Date.now()}`,
      name: "New package",
      length: "0",
      width: "0",
      height: "0",
      weight: "0",
    };
    update("packages", [...value.packages, item]);
  };

  const removePackage = (id) => {
    const packages = value.packages.filter((item) => item.id !== id);
    onChange({
      ...value,
      packages,
      defaultPackage:
        value.defaultPackage === id ? packages[0]?.id ?? "" : value.defaultPackage,
    });
  };

  return (
    <div className="grid min-w-0 gap-4">
      <SettingsCard title="Shipping Zones" description="Define supported regions for your frontend shipping options." icon={Truck}>
        <div className="mb-3 flex justify-end">
          <button type="button" onClick={() => { setZoneDraft({ id: "", name: "", locations: "" }); setFormError(""); }} className={primaryButtonClass}>
            <Plus size={15} aria-hidden="true" /> Add Zone
          </button>
        </div>
        {value.zones.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[#d9c7ae] px-4 py-8 text-center text-[12px] text-[#796754]">No shipping zones yet. Add a zone to begin.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-[11px]">
              <thead className="bg-[#f8f0e5] text-[#604f40]">
                <tr><th className="rounded-l-lg px-3 py-2.5">Zone</th><th className="px-3 py-2.5">Locations</th><th className="rounded-r-lg px-3 py-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody>
                {value.zones.map((zone) => (
                  <tr key={zone.id} className="border-b border-[#f1e8da] last:border-0">
                    <td className="px-3 py-3 font-extrabold text-[#302319]">{zone.name}</td>
                    <td className="px-3 py-3 text-[#604f40]">{zone.locations.join(", ")}</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => { setZoneDraft({ ...zone, locations: zone.locations.join(", ") }); setFormError(""); }} aria-label={`Edit ${zone.name}`} className="grid h-8 w-8 place-items-center rounded-full text-[#704316] hover:bg-[#fff0d6]"><Pencil size={15} /></button>
                        <button type="button" onClick={() => setZoneToDelete(zone)} aria-label={`Delete ${zone.name}`} className="grid h-8 w-8 place-items-center rounded-full text-[#a24737] hover:bg-[#f8e8df]"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SettingsCard>

      <SettingsCard title="Shipping Methods" description="Set local estimates and prices. No carrier integration is connected." icon={Truck}>
        <div className="grid gap-3 xl:grid-cols-2">
          {value.methods.map((method) => (
            <div key={method.id} className="rounded-[12px] border border-[#eee5d7] bg-white/70 p-4">
              <SettingsToggle checked={method.enabled} onChange={(enabled) => updateMethod(method.id, { enabled })} label={method.name} description={method.description} />
              <div className="mt-2 grid gap-3 sm:grid-cols-2">
                <SettingsField label="Method name" value={method.name} onChange={(next) => updateMethod(method.id, { name: next })} />
                <SettingsField label="Estimated delivery" value={method.delivery} onChange={(next) => updateMethod(method.id, { delivery: next })} />
                <SettingsField label="Shipping cost (PKR)" type="number" min="0" step="1" value={method.cost} onChange={(next) => updateMethod(method.id, { cost: next })} />
                <SettingsField label="Free shipping threshold (PKR)" type="number" min="0" step="1" value={method.threshold} onChange={(next) => updateMethod(method.id, { threshold: next })} />
                <SettingsField label="Minimum order amount (PKR)" type="number" min="0" step="1" value={method.minimum} onChange={(next) => updateMethod(method.id, { minimum: next })} />
                <SettingsField label="Description" value={method.description} onChange={(next) => updateMethod(method.id, { description: next })} />
              </div>
            </div>
          ))}
        </div>
      </SettingsCard>

      <SettingsCard title="Packaging Preferences" description="Edit package dimensions and choose the default parcel." icon={Package}>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div className="w-full sm:max-w-xs">
            <SettingsField label="Default Package" options={value.packages.map((item) => ({ value: item.id, label: item.name }))} value={value.defaultPackage} onChange={(next) => update("defaultPackage", next)} disabled={!value.packages.length} />
          </div>
          <button type="button" onClick={addPackage} className={buttonClass}><Plus size={15} /> Add Package</button>
        </div>
        {value.packages.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[#d9c7ae] px-4 py-6 text-center text-[11px] text-[#796754]">No packages configured.</p>
        ) : (
          <div className="grid gap-3 xl:grid-cols-2">
            {value.packages.map((item) => (
              <div key={item.id} className="rounded-[12px] border border-[#eee5d7] bg-white/70 p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <p className="text-[12px] font-extrabold text-[#302319]">{item.name}</p>
                  <button type="button" onClick={() => removePackage(item.id)} aria-label={`Remove ${item.name}`} className="grid h-8 w-8 place-items-center rounded-full text-[#a24737] hover:bg-[#f8e8df]"><Trash2 size={15} /></button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <SettingsField label="Package name" value={item.name} onChange={(next) => updatePackage(item.id, { name: next })} />
                  <SettingsField label="Weight (kg)" type="number" min="0" step="0.1" value={item.weight} onChange={(next) => updatePackage(item.id, { weight: next })} />
                  <SettingsField label="Length (cm)" type="number" min="0" step="0.1" value={item.length} onChange={(next) => updatePackage(item.id, { length: next })} />
                  <SettingsField label="Width (cm)" type="number" min="0" step="0.1" value={item.width} onChange={(next) => updatePackage(item.id, { width: next })} />
                  <SettingsField label="Height (cm)" type="number" min="0" step="0.1" value={item.height} onChange={(next) => updatePackage(item.id, { height: next })} />
                </div>
              </div>
            ))}
          </div>
        )}
      </SettingsCard>

      <SettingsCard title="Shipping Preferences" description="Operational notes saved locally as frontend settings." icon={Truck}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField label="Shipping Origin" value={value.origin} onChange={(next) => update("origin", next)} />
          <SettingsField label="Order Processing Time" value={value.processingTime} onChange={(next) => update("processingTime", next)} />
        </div>
        <div className="mt-3">
          <SettingsField label="Delivery Instructions" textarea value={value.deliveryInstructions} onChange={(next) => update("deliveryInstructions", next)} />
        </div>
        <div className="mt-2"><SettingsToggle checked={value.shippingNotifications} onChange={(next) => update("shippingNotifications", next)} label="Shipping notifications" description="Preference only; actual delivery messages require backend integration." /></div>
      </SettingsCard>

      {zoneDraft && (
        <SettingsDialog title={zoneDraft.id ? "Edit Shipping Zone" : "Add Shipping Zone"} onClose={() => setZoneDraft(null)} width="max-w-[460px]">
          <form onSubmit={saveZone} className="grid gap-3">
            <SettingsField label="Zone Name" value={zoneDraft.name} onChange={(next) => setZoneDraft({ ...zoneDraft, name: next })} />
            <SettingsField label="Locations (comma separated)" value={zoneDraft.locations} onChange={(next) => setZoneDraft({ ...zoneDraft, locations: next })} placeholder="Punjab, Sindh" hint="Add one or more cities, provinces, or regions." />
            {formError && <p role="alert" className="text-[11px] font-bold text-[#a24737]">{formError}</p>}
            <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setZoneDraft(null)} className={buttonClass}>Cancel</button>
              <button type="submit" className={primaryButtonClass}>Save Zone</button>
            </div>
          </form>
        </SettingsDialog>
      )}
      {zoneToDelete && (
        <SettingsDialog title="Delete Shipping Zone" onClose={() => setZoneToDelete(null)} width="max-w-[420px]">
          <p className="text-[12px] leading-relaxed text-[#604f40]">Delete the <strong>{zoneToDelete.name}</strong> zone? This change remains a draft until you save settings.</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setZoneToDelete(null)} className={buttonClass}>Cancel</button>
            <button type="button" onClick={() => { update("zones", value.zones.filter((zone) => zone.id !== zoneToDelete.id)); setZoneToDelete(null); }} className="min-h-10 rounded-full bg-[#a24737] px-4 text-[11px] font-extrabold text-white">Delete Zone</button>
          </div>
        </SettingsDialog>
      )}
    </div>
  );
}

function IntegrationsSettings({ value, onChange }) {
  const [testMessage, setTestMessage] = useState("");
  const [expanded, setExpanded] = useState("");
  const [disconnectTarget, setDisconnectTarget] = useState(null);
  const update = (key, nextValue) => onChange({ ...value, [key]: nextValue });
  const updateIntegration = (id, patch) =>
    update("integrations", value.integrations.map((item) => item.id === id ? { ...item, ...patch } : item));

  return (
    <div className="grid min-w-0 gap-4">
      <SettingsCard title="AI Stylist Configuration" description="Control which AI feature preferences are enabled in the frontend." icon={Sparkles}>
        <SettingsToggle checked={value.aiEnabled} onChange={(next) => update("aiEnabled", next)} label="Enable AI Stylist" />
        <div className="grid gap-0 sm:grid-cols-2 sm:gap-x-5">
          <SettingsToggle checked={value.outfitRecommendations} onChange={(next) => update("outfitRecommendations", next)} label="Outfit recommendations" />
          <SettingsToggle checked={value.virtualTryOn} onChange={(next) => update("virtualTryOn", next)} label="Virtual try-on" />
          <SettingsToggle checked={value.sizeRecommendations} onChange={(next) => update("sizeRecommendations", next)} label="AI size recommendations" />
        </div>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <SettingsField label="Recommendation Preference" options={["Balanced", "Personalized", "Popular styles"]} value={value.preference} onChange={(next) => update("preference", next)} />
          <SettingsField label="Default Recommendation Count" type="number" min="1" max="12" value={value.recommendationCount} onChange={(next) => update("recommendationCount", next)} />
        </div>
        <DemoNote tone="warning">AI feature switches are saved as local preferences. No AI provider or inference service is connected by this page.</DemoNote>
      </SettingsCard>

      <SettingsCard title="AI Service Configuration" description="No provider or model is configured in the current frontend." icon={KeyRound}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField label="Provider" value="Not configured" onChange={() => {}} disabled />
          <SettingsField label="Model / Service" value="Not configured" onChange={() => {}} disabled />
          <SettingsField label="API key" type="password" value="" onChange={() => {}} placeholder="Not configured" disabled hint="Credentials are not collected or stored in this frontend." />
          <div className="flex items-end">
            <button type="button" onClick={() => setTestMessage("Connection testing is unavailable: no backend AI service is configured.")} className={buttonClass}>Test Connection</button>
          </div>
        </div>
        {testMessage && <p role="status" className="mt-3 text-[11px] font-bold text-[#704316]">{testMessage}</p>}
        <div className="mt-3"><DemoNote tone="warning">Status: Not connected. The test button reports the current frontend-only limitation; it does not simulate a successful connection.</DemoNote></div>
      </SettingsCard>

      <SettingsCard title="Integrations" description="Available project areas are shown as frontend-only configuration preferences." icon={ExternalLink}>
        <div className="grid gap-3 md:grid-cols-2">
          {value.integrations.map((item) => (
            <div key={item.id} className="rounded-[12px] border border-[#eee5d7] bg-white/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-[12px] font-extrabold text-[#302319]">{item.name}</h3>
                  <p className="mt-1 text-[10px] text-[#796754]">{item.enabled ? "Enabled preference · connection not verified" : "Not connected"}</p>
                </div>
                <SettingsToggle checked={item.enabled} onChange={(enabled) => updateIntegration(item.id, { enabled })} label={`Enable ${item.name}`} />
              </div>
              <button type="button" onClick={() => setExpanded(expanded === item.id ? "" : item.id)} className={`${buttonClass} mt-3`}>Configure</button>
              {item.enabled && (
                <button type="button" onClick={() => setDisconnectTarget(item)} className="ml-2 mt-3 inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dfb3a6] px-4 text-[11px] font-extrabold text-[#a24737] hover:bg-[#f8e8df]">Disconnect</button>
              )}
              {expanded === item.id && <p className="mt-3 rounded-lg bg-[#f7f1e8] p-3 text-[10px] leading-relaxed text-[#604f40]">Configuration requires a backend integration. Enabling this item changes only the saved frontend preference.</p>}
            </div>
          ))}
        </div>
      </SettingsCard>

      {disconnectTarget && (
        <SettingsDialog title="Disconnect Integration" onClose={() => setDisconnectTarget(null)} width="max-w-[420px]">
          <p className="text-[12px] leading-relaxed text-[#604f40]">Turn off the local preference for <strong>{disconnectTarget.name}</strong>? No remote service will be contacted.</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setDisconnectTarget(null)} className={buttonClass}>Cancel</button>
            <button type="button" onClick={() => { updateIntegration(disconnectTarget.id, { enabled: false }); setDisconnectTarget(null); }} className="min-h-10 rounded-full bg-[#a24737] px-4 text-[11px] font-extrabold text-white">Disconnect</button>
          </div>
        </SettingsDialog>
      )}
    </div>
  );
}

const permissionGroups = [
  "Dashboard",
  "Products",
  "Orders",
  "Customers",
  "Inventory",
  "Analytics",
  "Coupons",
  "Content",
  "Settings",
];
const userRoles = ["Super Admin", "Admin", "Manager", "Staff"];

function UsersSettings({ users, onUsersChange, permissions, onPermissionsChange }) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All roles");
  const [statusFilter, setStatusFilter] = useState("All statuses");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState("");
  const [selectedRole, setSelectedRole] = useState("Manager");
  const pageSize = 5;

  const filteredUsers = useMemo(() => users.filter((user) => {
    const query = search.trim().toLowerCase();
    const matchesText = !query || `${user.name} ${user.email}`.toLowerCase().includes(query);
    const matchesRole = roleFilter === "All roles" || user.role === roleFilter;
    const matchesStatus = statusFilter === "All statuses" || user.status === statusFilter;
    return matchesText && matchesRole && matchesStatus;
  }), [users, search, roleFilter, statusFilter]);
  const pageCount = Math.max(1, Math.ceil(filteredUsers.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const visibleUsers = filteredUsers.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const openForm = (mode, user = null) => {
    setError("");
    setDraft(user ? { ...user } : { id: "", name: "", email: "", role: "Staff", status: "Active", lastActive: "Never" });
    setModal(mode);
  };

  const saveUser = (event) => {
    event.preventDefault();
    if (!draft.name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email)) {
      setError("Enter a name and a valid email address.");
      return;
    }
    const duplicate = users.some((user) => user.email.toLowerCase() === draft.email.trim().toLowerCase() && user.id !== draft.id);
    if (duplicate) {
      setError("A user with this email already exists.");
      return;
    }
    if (modal === "edit") {
      onUsersChange(users.map((user) => user.id === draft.id ? { ...draft, name: draft.name.trim(), email: draft.email.trim() } : user));
    } else {
      onUsersChange([...users, { ...draft, id: `user-${Date.now()}`, name: draft.name.trim(), email: draft.email.trim() }]);
    }
    setModal(null);
  };

  const togglePermission = (permission) => {
    const current = permissions[selectedRole] ?? [];
    const updated = current.includes(permission)
      ? current.filter((item) => item !== permission)
      : [...current, permission];
    onPermissionsChange({ ...permissions, [selectedRole]: updated });
  };

  return (
    <div className="grid min-w-0 gap-4">
      <SettingsCard title="Admin Users" description="Manage frontend demo user records. These roles are not enforced by a backend." icon={Users}>
        <div className="mb-3 grid gap-2 sm:grid-cols-[minmax(200px,1fr)_160px_160px_auto]">
          <label className="flex h-10 items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
            <Search size={16} className="shrink-0 text-[#796754]" />
            <input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Search name or email" className="min-w-0 flex-1 bg-transparent text-[11px] outline-none" />
          </label>
          <select value={roleFilter} onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }} aria-label="Filter users by role" className={fieldClass.replace("mt-1 ", "")}>
            <option>All roles</option>{userRoles.map((role) => <option key={role}>{role}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter users by status" className={fieldClass.replace("mt-1 ", "")}>
            <option>All statuses</option><option>Active</option><option>Inactive</option>
          </select>
          <button type="button" onClick={() => openForm("add")} className={primaryButtonClass}><Plus size={15} /> Add User</button>
        </div>
        {visibleUsers.length === 0 ? (
          <div className="rounded-[10px] border border-dashed border-[#d9c7ae] px-4 py-8 text-center text-[12px] text-[#796754]">No users match these filters.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-[11px]">
              <thead className="bg-[#f8f0e5] text-[#604f40]">
                <tr><th className="rounded-l-lg px-3 py-2.5">User</th><th className="px-3 py-2.5">Role</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Last active</th><th className="rounded-r-lg px-3 py-2.5 text-right">Actions</th></tr>
              </thead>
              <tbody>
                {visibleUsers.map((user) => (
                  <tr key={user.id} className="border-b border-[#f1e8da] last:border-0">
                    <td className="px-3 py-3"><p className="font-extrabold text-[#302319]">{user.name}</p><p className="mt-0.5 text-[10px] text-[#796754]">{user.email}</p></td>
                    <td className="px-3 py-3 text-[#604f40]">{user.role}</td>
                    <td className="px-3 py-3"><button type="button" onClick={() => onUsersChange(users.map((item) => item.id === user.id ? { ...item, status: item.status === "Active" ? "Inactive" : "Active" } : item))} className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${user.status === "Active" ? "bg-[#edf4e9] text-[#486a37]" : "bg-[#f3eee7] text-[#796754]"}`}>{user.status} · toggle</button></td>
                    <td className="px-3 py-3 text-[#604f40]">{user.lastActive}</td>
                    <td className="px-3 py-3">
                      <div className="flex justify-end gap-1">
                        <button type="button" aria-label={`View ${user.name}`} onClick={() => { setDraft(user); setModal("view"); }} className="grid h-8 w-8 place-items-center rounded-full text-[#704316] hover:bg-[#fff0d6]"><Eye size={15} /></button>
                        <button type="button" aria-label={`Edit ${user.name}`} onClick={() => openForm("edit", user)} className="grid h-8 w-8 place-items-center rounded-full text-[#704316] hover:bg-[#fff0d6]"><Pencil size={15} /></button>
                        <button type="button" aria-label={`Delete ${user.name}`} onClick={() => { setDraft(user); setModal("delete"); }} className="grid h-8 w-8 place-items-center rounded-full text-[#a24737] hover:bg-[#f8e8df]"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee5d7] pt-3">
          <p className="text-[10px] font-semibold text-[#796754]">{filteredUsers.length ? `Showing ${(currentPage - 1) * pageSize + 1}–${Math.min(currentPage * pageSize, filteredUsers.length)} of ${filteredUsers.length}` : "0 users"}</p>
          <div className="flex items-center gap-2">
            <button type="button" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)} className={buttonClass}>Previous</button>
            <span className="text-[10px] font-bold text-[#604f40]">Page {currentPage} of {pageCount}</span>
            <button type="button" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)} className={buttonClass}>Next</button>
          </div>
        </div>
      </SettingsCard>

      <SettingsCard title="Roles & Permissions" description="Edit frontend permission presets. These settings do not enforce server authorization." icon={ShieldCheck}>
        <div className="mb-3 max-w-xs">
          <SettingsField label="Role" options={userRoles} value={selectedRole} onChange={setSelectedRole} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {permissionGroups.map((permission) => (
            <label key={permission} className="flex min-h-10 items-center gap-2 rounded-[9px] border border-[#eee5d7] bg-white px-3 text-[11px] font-semibold text-[#604f40]">
              <input type="checkbox" checked={(permissions[selectedRole] ?? []).includes(permission)} onChange={() => togglePermission(permission)} className="accent-[#704316]" />
              {permission}
            </label>
          ))}
        </div>
      </SettingsCard>

      {(modal === "add" || modal === "edit") && draft && (
        <SettingsDialog title={modal === "add" ? "Add Admin User" : "Edit Admin User"} onClose={() => setModal(null)} width="max-w-[460px]">
          <form onSubmit={saveUser} className="grid gap-3">
            <SettingsField label="Name" value={draft.name} onChange={(next) => setDraft({ ...draft, name: next })} />
            <SettingsField label="Email" type="email" value={draft.email} onChange={(next) => setDraft({ ...draft, email: next })} />
            <SettingsField label="Role" options={userRoles} value={draft.role} onChange={(next) => setDraft({ ...draft, role: next })} />
            <SettingsField label="Status" options={["Active", "Inactive"]} value={draft.status} onChange={(next) => setDraft({ ...draft, status: next })} />
            {error && <p role="alert" className="text-[11px] font-bold text-[#a24737]">{error}</p>}
            <div className="mt-2 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setModal(null)} className={buttonClass}>Cancel</button>
              <button type="submit" className={primaryButtonClass}>{modal === "add" ? "Add User" : "Save User"}</button>
            </div>
          </form>
        </SettingsDialog>
      )}
      {modal === "view" && draft && (
        <SettingsDialog title="User Details" onClose={() => setModal(null)} width="max-w-[420px]">
          <dl className="grid gap-3 text-[12px]">
            {[["Name", draft.name], ["Email", draft.email], ["Role", draft.role], ["Status", draft.status], ["Last active", draft.lastActive]].map(([label, text]) => <div key={label} className="flex justify-between gap-4 border-b border-[#eee5d7] pb-2"><dt className="font-bold text-[#796754]">{label}</dt><dd className="text-right font-semibold text-[#302319]">{text}</dd></div>)}
          </dl>
          <button type="button" onClick={() => setModal(null)} className={`${primaryButtonClass} mt-5`}>Close</button>
        </SettingsDialog>
      )}
      {modal === "delete" && draft && (
        <SettingsDialog title="Delete Admin User" onClose={() => setModal(null)} width="max-w-[420px]">
          <p className="text-[12px] leading-relaxed text-[#604f40]">Delete <strong>{draft.name}</strong> from this local user list? This draft is removed only after you save settings.</p>
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setModal(null)} className={buttonClass}>Cancel</button>
            <button type="button" onClick={() => { onUsersChange(users.filter((user) => user.id !== draft.id)); setModal(null); }} className="min-h-10 rounded-full bg-[#a24737] px-4 text-[11px] font-extrabold text-white">Delete User</button>
          </div>
        </SettingsDialog>
      )}
    </div>
  );
}

function NotificationsSettings({ value, onChange }) {
  const [preview, setPreview] = useState(null);
  const update = (key, nextValue) => onChange({ ...value, [key]: nextValue });
  const updateTemplate = (group, id, patch) =>
    update(group, value[group].map((template) => template.id === id ? { ...template, ...patch } : template));
  const renderTemplates = (group, title) => (
    <SettingsCard title={title} description="Edit frontend notification preferences and template drafts." icon={Mail}>
      <div className="divide-y divide-[#f1e8da]">
        {value[group].map((template) => (
          <NotificationTemplate
            key={template.id}
            template={template}
            onChange={(patch) => updateTemplate(group, template.id, patch)}
            onPreview={() => setPreview(template)}
          />
        ))}
      </div>
    </SettingsCard>
  );

  return (
    <div className="grid min-w-0 gap-4">
      <SettingsCard title="Notification Channels" description="Channel preferences only; delivery requires a backend service." icon={Mail}>
        <div className="grid gap-0 sm:grid-cols-2 sm:gap-x-6">
          <SettingsToggle checked={value.channels.email} onChange={(next) => update("channels", { ...value.channels, email: next })} label="Email channel" description="No email service is connected." />
          <SettingsToggle checked={value.channels.inApp} onChange={(next) => update("channels", { ...value.channels, inApp: next })} label="In-app channel" description="Local preference; no live push service is connected." />
        </div>
      </SettingsCard>
      {renderTemplates("admin", "Admin Notifications")}
      {renderTemplates("customer", "Customer Notifications")}
      <DemoNote tone="warning">Saving templates stores drafts in this browser. Email and in-app notification delivery require backend integration.</DemoNote>
      {preview && (
        <SettingsDialog title="Notification Preview" onClose={() => setPreview(null)} width="max-w-[500px]">
          <p className="text-[10px] font-bold uppercase tracking-wide text-[#796754]">Subject</p>
          <p className="mt-1 rounded-lg bg-white p-3 text-[12px] font-extrabold text-[#302319]">{replaceTemplateTokens(preview.subject)}</p>
          <p className="mt-4 text-[10px] font-bold uppercase tracking-wide text-[#796754]">Message</p>
          <p className="mt-1 whitespace-pre-wrap rounded-lg bg-white p-3 text-[12px] leading-relaxed text-[#604f40]">{replaceTemplateTokens(preview.body)}</p>
          <p className="mt-3 text-[10px] text-[#796754]">Preview values are examples; actual content depends on backend data.</p>
        </SettingsDialog>
      )}
    </div>
  );
}

function NotificationTemplate({ template, onChange, onPreview }) {
  const [editing, setEditing] = useState(false);
  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-center gap-3">
        <SettingsToggle checked={template.enabled} onChange={(enabled) => onChange({ enabled })} label={template.label} />
        <div className="ml-auto flex items-center gap-2">
          <select value={template.channel} onChange={(event) => onChange({ channel: event.target.value })} aria-label={`${template.label} channel`} className="h-9 rounded-lg border border-[#e5d5c1] bg-white px-2 text-[10px] font-bold text-[#604f40]">
            <option value="email">Email</option><option value="inApp">In-app</option><option value="both">Both</option>
          </select>
          <button type="button" onClick={() => setEditing(!editing)} className={buttonClass}>{editing ? "Close editor" : "Edit template"}</button>
          <button type="button" onClick={onPreview} className={buttonClass}>Preview</button>
        </div>
      </div>
      {editing && (
        <div className="mt-3 grid gap-3 rounded-[10px] bg-[#f8f0e5] p-3">
          <SettingsField label="Subject" value={template.subject} onChange={(next) => onChange({ subject: next })} />
          <SettingsField label="Message body" textarea value={template.body} onChange={(next) => onChange({ body: next })} hint="Available tokens: {{customer_name}}, {{order_number}}, {{store_name}}, {{product_name}}" />
        </div>
      )}
    </div>
  );
}

function replaceTemplateTokens(text) {
  return text
    .replaceAll("{{customer_name}}", "Ayesha Khan")
    .replaceAll("{{order_number}}", "#AF128457")
    .replaceAll("{{store_name}}", "AI Fashion")
    .replaceAll("{{product_name}}", "Classic Blazer Jacket");
}

function SecuritySettings({ value, onChange }) {
  const [password, setPassword] = useState({ current: "", next: "", confirm: "" });
  const [visible, setVisible] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState("");
  const update = (key, nextValue) => onChange({ ...value, [key]: nextValue });
  const strength = password.next.length === 0 ? 0
    : password.next.length < 8 ? 1
      : password.next.length < 12 ? 2
        : 3;
  const strengthLabels = ["Not entered", "Weak", "Fair", "Strong"];

  const submitPassword = (event) => {
    event.preventDefault();
    setPasswordMessage("");
    if (!password.current.trim()) {
      setPasswordMessage("Enter your current password.");
      return;
    }
    if (password.next.length < 8) {
      setPasswordMessage("Use at least 8 characters for the new password.");
      return;
    }
    if (password.next !== password.confirm) {
      setPasswordMessage("The new password and confirmation do not match.");
      return;
    }
    setPasswordMessage("Password changes require the authentication backend. No password was changed.");
    setPassword({ current: "", next: "", confirm: "" });
  };

  return (
    <div className="grid min-w-0 gap-4 xl:grid-cols-2">
      <SettingsCard title="Admin Account Security" description="Password changes are validated in the UI but require backend authentication." icon={KeyRound}>
        <form onSubmit={submitPassword} className="grid gap-3">
          {[
            ["current", "Current Password"],
            ["next", "New Password"],
            ["confirm", "Confirm New Password"],
          ].map(([key, label]) => (
            <label key={key} className="block text-[11px] font-extrabold text-[#302319]">
              {label}
              <span className="mt-1 flex h-11 items-center gap-2 rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                <input aria-label={label} type={visible ? "text" : "password"} autoComplete={key === "current" ? "current-password" : "new-password"} value={password[key]} onChange={(event) => setPassword({ ...password, [key]: event.target.value })} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none" />
                {key === "next" && <button type="button" aria-label={visible ? "Hide passwords" : "Show passwords"} onClick={() => setVisible(!visible)} className="grid h-8 w-8 place-items-center rounded-full text-[#704316]">{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button>}
              </span>
            </label>
          ))}
          <div>
            <div className="flex items-center justify-between text-[10px] font-bold text-[#604f40]"><span>Password strength</span><span>{strengthLabels[strength]}</span></div>
            <div className="mt-1 grid grid-cols-3 gap-1" aria-label={`Password strength: ${strengthLabels[strength]}`}>
              {[1, 2, 3].map((segment) => <span key={segment} className={`h-1.5 rounded-full ${strength >= segment ? (strength === 1 ? "bg-[#b24d42]" : strength === 2 ? "bg-[#d4a83d]" : "bg-[#607e48]") : "bg-[#e9dfd1]"}`} />)}
            </div>
          </div>
          {passwordMessage && <p role="status" className="text-[11px] font-bold text-[#704316]">{passwordMessage}</p>}
          <button type="submit" className={primaryButtonClass}>Validate Password Change</button>
        </form>
      </SettingsCard>

      <SettingsCard title="Session Settings" description="Preferences are stored locally; active sessions are not available without authentication services." icon={ShieldCheck}>
        <div className="grid gap-3 sm:grid-cols-2">
          <SettingsField label="Session Timeout" options={["1 Hour", "6 Hours", "12 Hours", "24 Hours"]} value={value.sessionTimeout} onChange={(next) => update("sessionTimeout", next)} />
          <div />
        </div>
        <SettingsToggle checked={value.rememberMe} onChange={(next) => update("rememberMe", next)} label="Remember me preference" description="A UI preference only; no session token is created." />
        <SettingsToggle checked={value.automaticLogout} onChange={(next) => update("automaticLogout", next)} label="Automatic logout preference" description="Enforcement requires backend session support." />
        <div className="mt-4 rounded-[10px] border border-[#eee5d7] bg-white p-3">
          <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#302319]"><UserRound size={16} className="text-[#704316]" /> Current browser session</div>
          <p className="mt-1 text-[10px] leading-relaxed text-[#796754]">Session details, device history, and remote session revocation are not provided by the current frontend.</p>
        </div>
      </SettingsCard>

      <SettingsCard title="Security Preferences" description="Local preference controls only. Two-factor verification is not implemented." icon={ShieldCheck}>
        <SettingsToggle checked={value.loginNotifications} onChange={(next) => update("loginNotifications", next)} label="Login notification preference" />
        <SettingsToggle checked={value.passwordChangeNotifications} onChange={(next) => update("passwordChangeNotifications", next)} label="Password change notification preference" />
        <SettingsToggle checked={false} onChange={() => {}} disabled label="Two-factor authentication" description="Not connected: secure enrollment and verification require backend support." />
      </SettingsCard>

      <SettingsCard title="Security Activity" description="Recent activity is unavailable because this project does not expose authentication logs." icon={ShieldCheck}>
        <div className="rounded-[10px] border border-dashed border-[#d9c7ae] px-4 py-8 text-center">
          <p className="text-[12px] font-extrabold text-[#604f40]">No security activity available</p>
          <p className="mt-1 text-[10px] text-[#796754]">Login history and security events require backend authentication logging.</p>
        </div>
      </SettingsCard>
    </div>
  );
}

export {
  StoreSettings,
  PaymentsSettings,
  ShippingSettings,
  IntegrationsSettings,
  UsersSettings,
  NotificationsSettings,
  SecuritySettings,
  buttonClass,
  primaryButtonClass,
};
