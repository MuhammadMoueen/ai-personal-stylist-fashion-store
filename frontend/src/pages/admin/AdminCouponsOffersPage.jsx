import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Copy,
  Edit3,
  Gift,
  HandCoins,
  Percent,
  Search,
  Ticket,
  Trash2,
  WalletCards,
  X,
} from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import {
  activeOfferBanners,
} from "../../data/adminCouponsData.js";
import { apiRequest } from "../../lib/apiClient.js";

const summaryIcons = {
  coupon: Ticket,
  percent: Percent,
  gift: Gift,
  hand: HandCoins,
  coins: WalletCards,
};

const emptyCoupon = {
  code: "",
  title: "",
  description: "",
  discount: "10% OFF",
  minOrder: "Rs. 2,000",
  usage: "0",
  startDate: new Date().toISOString().slice(0, 10),
  expiryDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
  status: "Active",
};

function CouponModal({ coupon, onClose, onSave }) {
  const [form, setForm] = useState(coupon ? { ...coupon } : emptyCoupon);
  const [error, setError] = useState("");

  const update = (event) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.code.trim() || !form.description.trim()) {
      setError("Code and description are required.");
      return;
    }
    if (!form.startDate || !form.expiryDate || form.expiryDate <= form.startDate) {
      setError("Expiry date must be after the start date.");
      return;
    }
    onSave({ ...form, code: form.code.trim().toUpperCase(), title: form.title.trim() || form.code.trim().toUpperCase() });
  };

  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="w-full max-w-[560px] rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {coupon ? "Edit Coupon" : "Create Coupon"}
          </h2>
          <button type="button" onClick={onClose} aria-label="Close coupon form" className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8]">
            <X size={18} />
          </button>
        </div>
        {error && <p role="alert" className="mt-3 rounded-[10px] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]">{error}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ["code", "Coupon Code"],
            ["title", "Title"],
            ["minOrder", "Minimum Order"],
          ].map(([name, label]) => (
            <label key={name} className={`text-[12px] font-extrabold text-[#302319] ${name === "validity" ? "sm:col-span-2" : ""}`}>
              {label}
              <input name={name} value={form[name]} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none" />
            </label>
          ))}
          <label className="text-[12px] font-extrabold text-[#302319]">
            Start Date
            <input type="date" name="startDate" value={form.startDate} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none" />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Expiry Date
            <input type="date" name="expiryDate" value={form.expiryDate} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none" />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
            Description
            <input name="description" value={form.description} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] outline-none" />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Discount
            <select name="discount" value={form.discount} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px]">
              {["10% OFF", "15% OFF", "20% OFF", "25% OFF", "30% OFF", "Rs. 500 OFF", "Rs. 1000 OFF"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Status
            <select name="status" value={form.status} onChange={update} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px]">
              <option>Active</option><option>Inactive</option>
            </select>
          </label>
        </div>
        <button type="submit" className="mt-5 min-h-12 w-full rounded-full bg-[#704316] text-[13px] font-extrabold text-white">
          {coupon ? "Save Coupon" : "Create Coupon"}
        </button>
      </form>
    </div>
  );
}

function AdminCouponsOffersPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("Coupons");
  const [coupons, setCoupons] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [modalCoupon, setModalCoupon] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const pageSize = 6;

  useEffect(() => {
    const controller = new AbortController();
    const loadCoupons = async () => {
      try {
        const page = await apiRequest("/admin/coupons/?page_size=100", { signal: controller.signal });
        const records = Array.isArray(page) ? page : page.results || [];
        const mapped = records.map((coupon) => ({
          id: coupon.id,
          code: coupon.code,
          title: coupon.description || coupon.code,
          description: coupon.description || "",
          discount: coupon.discount_type === "Percentage"
            ? `${Number(coupon.discount_value)}% OFF`
            : `Rs. ${Number(coupon.discount_value).toLocaleString("en-PK")} OFF`,
          discount_type: coupon.discount_type,
          discount_value: coupon.discount_value,
          minOrder: `Rs. ${Number(coupon.minimum_order_amount).toLocaleString("en-PK")}`,
          minimum_order_amount: coupon.minimum_order_amount,
          usage: `${coupon.total_usage_count || 0}${coupon.usage_limit ? ` / ${coupon.usage_limit}` : ""}`,
          usage_limit: coupon.usage_limit,
          startDate: coupon.start_date?.slice(0, 10) || "",
          expiryDate: coupon.expiry_date?.slice(0, 10) || "",
          validity: `${coupon.start_date?.slice(0, 10) || ""} – ${coupon.expiry_date?.slice(0, 10) || ""}`,
          status: coupon.is_active ? "Active" : "Inactive",
        }));
        if (!controller.signal.aborted) {
          setCoupons(mapped);
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    loadCoupons();
    return () => controller.abort();
  }, []);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    return coupons.filter((coupon) => {
      const matchesSearch =
        !query ||
        coupon.code.toLowerCase().includes(query) ||
        coupon.title.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All Status" || coupon.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [coupons, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const pageCoupons = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const mapSavedCoupon = (coupon) => ({
    id: coupon.id,
    code: coupon.code,
    title: coupon.description || coupon.code,
    description: coupon.description || "",
    discount: coupon.discount_type === "Percentage"
      ? `${Number(coupon.discount_value)}% OFF`
      : `Rs. ${Number(coupon.discount_value).toLocaleString("en-PK")} OFF`,
    discount_type: coupon.discount_type,
    discount_value: coupon.discount_value,
    minOrder: `Rs. ${Number(coupon.minimum_order_amount).toLocaleString("en-PK")}`,
    minimum_order_amount: coupon.minimum_order_amount,
    usage: `${coupon.total_usage_count || 0}${coupon.usage_limit ? ` / ${coupon.usage_limit}` : ""}`,
    usage_limit: coupon.usage_limit,
    startDate: coupon.start_date?.slice(0, 10) || "",
    expiryDate: coupon.expiry_date?.slice(0, 10) || "",
    validity: `${coupon.start_date?.slice(0, 10) || ""} – ${coupon.expiry_date?.slice(0, 10) || ""}`,
    status: coupon.is_active ? "Active" : "Inactive",
  });

  const saveCoupon = async (values) => {
    const percentage = values.discount.includes("%");
    const discountValue = percentage
      ? Number(values.discount.replace(/[^0-9.]/g, "")) || 10
      : Number(values.discount.replace(/[^0-9.]/g, "")) || 500;
    const minimumOrder = Number(String(values.minOrder).replace(/[^0-9.]/g, "")) || 0;
    const body = {
      code: values.code,
      description: values.description,
      discount_type: percentage ? "Percentage" : "Fixed",
      discount_value: discountValue,
      minimum_order_amount: minimumOrder,
      start_date: `${values.startDate}T00:00:00Z`,
      expiry_date: `${values.expiryDate}T23:59:59Z`,
      is_active: values.status === "Active",
    };
    try {
      const saved = modalMode === "edit"
        ? await apiRequest(`/admin/coupons/${encodeURIComponent(modalCoupon.code)}/`, { method: "PATCH", body })
        : await apiRequest("/admin/coupons/", { method: "POST", body });
      const mapped = mapSavedCoupon(saved);
      setCoupons((current) => modalMode === "edit"
        ? current.map((coupon) => coupon.code === modalCoupon.code ? mapped : coupon)
        : [mapped, ...current]);
      setModalMode(null);
      setModalCoupon(null);
    } catch (error) {
      setLoadError(error.message || "Coupon could not be saved.");
    }
  };

  const copyCoupon = async (coupon) => {
    try {
      const saved = await apiRequest("/admin/coupons/", {
        method: "POST",
        body: {
          code: `${coupon.code}-COPY`,
          description: `${coupon.title} Copy`,
          discount_type: coupon.discount_type || "Percentage",
          discount_value: coupon.discount_value || 10,
          minimum_order_amount: coupon.minimum_order_amount || 0,
          start_date: `${coupon.startDate}T00:00:00Z`,
          expiry_date: `${coupon.expiryDate}T23:59:59Z`,
          is_active: true,
        },
      });
      setCoupons((current) => [mapSavedCoupon(saved), ...current]);
    } catch (error) {
      setLoadError(error.message || "Coupon could not be copied.");
    }
  };

  const deleteCoupon = async (coupon) => {
    if (!window.confirm(`Delete coupon ${coupon.code}?`)) return;
    try {
      await apiRequest(`/admin/coupons/${encodeURIComponent(coupon.code)}/`, { method: "DELETE" });
      setCoupons((current) => current.filter((item) => item.code !== coupon.code));
    } catch (error) {
      setLoadError(error.message || "Coupon could not be deleted.");
    }
  };

  const toggleAll = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected =
        pageCoupons.length > 0 &&
        pageCoupons.every((coupon) => next.has(coupon.code));
      pageCoupons.forEach((coupon) => {
        if (allSelected) next.delete(coupon.code);
        else next.add(coupon.code);
      });
      return next;
    });
  };

  const toggleOne = (code) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const allSelected =
    pageCoupons.length > 0 &&
    pageCoupons.every((coupon) => selectedIds.has(coupon.code));

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} activeItem="Coupons & Offers" />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader onOpenSidebar={() => setSidebarOpen(true)} title="Coupons & Offers" subtitle="Create, manage, and track discount coupons and special offers." showWelcome={false} />
        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {loadError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              {loadError}
            </p>
          )}
          {isLoading && (
            <p role="status" className="mb-4 text-[12px] font-bold text-[#604f40]">Loading coupons...</p>
          )}
          <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Coupon summary">
            {[
              { label: "Active Coupons", value: coupons.filter((coupon) => coupon.status === "Active").length, icon: "coupon" },
              { label: "Percentage", value: coupons.filter((coupon) => coupon.discount?.includes("%")).length, icon: "percent" },
              { label: "Fixed Offers", value: coupons.filter((coupon) => !coupon.discount?.includes("%")).length, icon: "gift" },
              { label: "Uses", value: coupons.reduce((total, coupon) => total + Number(String(coupon.usage).split("/")[0].trim() || 0), 0), icon: "coins" },
              { label: "Inactive", value: coupons.filter((coupon) => coupon.status !== "Active").length, icon: "hand" },
            ].map(({ label, value, icon }) => {
              const Icon = summaryIcons[icon];
              return (
                <article key={label} className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#a66b24]">
                    <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                    <p className="mt-1 flex flex-wrap items-end gap-2 text-[21px] font-extrabold leading-none">
                      {value}
                    </p>
                  </div>
                </article>
              );
            })}
          </section>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex rounded-[10px]">
              {["Coupons", "Offers"].map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`flex h-[44px] items-center gap-2 rounded-[9px] px-5 text-[12px] font-extrabold ${
                    activeTab === tab
                      ? "bg-[linear-gradient(90deg,#b88531,#704316)] text-white"
                      : "ml-2 border border-[#eee5d7] bg-[#fffaf4] text-[#604f40]"
                  }`}
                >
                  {tab === "Coupons" ? <Ticket size={17} /> : <Gift size={17} />}
                  {tab}
                </button>
              ))}
            </div>
            {activeTab === "Coupons" && (
              <div className="grid w-full gap-2 sm:w-auto sm:grid-cols-[minmax(220px,1fr)_150px_auto] md:flex md:w-auto">
                <label className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 md:w-[360px]">
                  <Search size={18} className="text-[#604f40]" />
                  <input value={search} onChange={(event) => { setSearch(event.target.value); setCurrentPage(1); }} placeholder="Search by code or title..." className="min-w-0 flex-1 bg-transparent text-[12px] outline-none" />
                </label>
                <select value={statusFilter} onChange={(event) => { setStatusFilter(event.target.value); setCurrentPage(1); }} className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold">
                  {["All Status", "Active", "Inactive"].map((status) => <option key={status}>{status}</option>)}
                </select>
                <button type="button" onClick={() => { setModalCoupon(null); setModalMode("add"); }} className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-5 text-[12px] font-extrabold text-white">
                  <span className="text-[18px]">+</span> Create Coupon
                </button>
              </div>
            )}
          </div>

          {activeTab === "Coupons" ? (
            <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3">
              {selectedIds.size > 0 && (
                <div className="mb-3 flex justify-between rounded-[9px] border border-[#eadbc7] bg-[#fff3df] px-3 py-2 text-[12px] font-bold text-[#704316]">
                  <span>{selectedIds.size} coupon(s) selected</span>
                  <button type="button" onClick={() => setSelectedIds(new Set())} className="underline">Clear</button>
                </div>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1040px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                      <th className="w-[48px] px-3 py-3"><input type="checkbox" checked={allSelected} onChange={toggleAll} className="h-4 w-4 accent-[#704316]" /></th>
                      <th className="px-2 py-3">Coupon Code</th><th className="px-2 py-3">Title / Description</th><th className="px-2 py-3">Discount</th><th className="px-2 py-3">Min. Order</th><th className="px-2 py-3">Usage</th><th className="px-2 py-3">Validity</th><th className="px-2 py-3">Status</th><th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pageCoupons.map((coupon) => (
                      <tr key={coupon.code} className="border-b border-[#f1e8da] last:border-b-0">
                        <td className="px-3 py-3"><input type="checkbox" checked={selectedIds.has(coupon.code)} onChange={() => toggleOne(coupon.code)} className="h-4 w-4 accent-[#704316]" /></td>
                        <td className="px-2 py-3"><span className="inline-flex rounded-[7px] border border-[#eadbc7] bg-[#fff0d6] px-2.5 py-1.5 text-[11px] font-extrabold">{coupon.code}</span></td>
                        <td className="px-2 py-3"><p className="text-[12px] font-extrabold">{coupon.title}</p><p className="mt-1 text-[10px] text-[#604f40]">{coupon.description}</p></td>
                        <td className="px-2 py-3"><span className={`rounded-[7px] px-2.5 py-1.5 text-[11px] font-extrabold ${coupon.discount === "Free Ship" ? "bg-[#e8e8ff] text-[#5556a8]" : "bg-[#ddf3df] text-[#2c7a43]"}`}>{coupon.discount}</span></td>
                        <td className="px-2 py-3 text-[11px] font-extrabold">{coupon.minOrder}</td>
                        <td className="px-2 py-3 text-[11px] font-extrabold">{coupon.usage}</td>
                        <td className="px-2 py-3"><span className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-bold text-[#604f40]"><CalendarDays size={15} /> {coupon.validity}</span></td>
                        <td className="px-2 py-3"><span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${coupon.status === "Scheduled" ? "bg-[#fff0c9] text-[#986619]" : "bg-[#ddf3df] text-[#2c7a43]"}`}>{coupon.status === "Scheduled" ? <Clock3 size={14} /> : <CheckCircle2 size={14} />}{coupon.status}</span></td>
                        <td className="px-3 py-3"><div className="flex justify-end gap-2">
                          <button type="button" onClick={() => { setModalCoupon(coupon); setModalMode("edit"); }} aria-label={`Edit ${coupon.code}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#704316]"><Edit3 size={15} /></button>
                          <button type="button" onClick={() => copyCoupon(coupon)} aria-label={`Copy ${coupon.code}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#704316]"><Copy size={15} /></button>
                          <button type="button" onClick={() => deleteCoupon(coupon)} aria-label={`Delete ${coupon.code}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#b24d42]"><Trash2 size={15} /></button>
                        </div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-col gap-3 border-t border-[#eee5d7] px-1 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[12px] font-bold text-[#604f40]">Showing {(safePage - 1) * pageSize + 1} – {Math.min(safePage * pageSize, filtered.length)} of {coupons.length} coupons</p>
                <nav className="flex items-center gap-1">
                  <button type="button" disabled={safePage === 1} onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40">‹</button>
                  {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                    <button key={page} type="button" onClick={() => setCurrentPage(page)} className={`grid h-9 w-9 place-items-center rounded-[7px] text-[12px] font-extrabold ${safePage === page ? "bg-[#704316] text-white" : "border border-[#eadbc7]"}`}>{page}</button>
                  ))}
                  <button type="button" disabled={safePage === totalPages} onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))} className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40">›</button>
                </nav>
              </footer>
            </section>
          ) : (
            <section className="mt-5">
              <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 font-display text-[20px] font-bold"><Gift size={22} className="text-[#704316]" /> Active Offers</h2></div>
              <div className="grid gap-3 lg:grid-cols-3">
                {activeOfferBanners.map((offer) => <img key={offer.title} src={offer.image} alt={offer.title} className="h-[180px] w-full rounded-[16px] border border-[#eee5d7] object-cover" />)}
              </div>
            </section>
          )}
        </div>
      </main>
      {modalMode && <CouponModal coupon={modalCoupon} onClose={() => { setModalMode(null); setModalCoupon(null); }} onSave={saveCoupon} />}
    </div>
  );
}

export default AdminCouponsOffersPage;
