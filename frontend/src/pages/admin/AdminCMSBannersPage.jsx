import { useMemo, useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import CMSImagePicker from "../../components/admin/cms/CMSImagePicker.jsx";
import { readAdminCmsData, saveAdminCmsData } from "../../data/adminCmsData.js";

const emptyBanner = {
  title: "",
  description: "",
  placement: "Home Hero",
  image: "",
  status: "Draft",
  startDate: "",
  endDate: "",
};

const placements = [
  "Home Hero",
  "Campaign Strip",
  "Collection Feature",
  "Category Header",
];

function BannerModal({ mode, banner, onClose, onSave }) {
  const [form, setForm] = useState(() =>
    banner ? { ...banner } : { ...emptyBanner },
  );
  const [error, setError] = useState("");

  if (mode === "view") {
    return (
      <div
        className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="banner-preview-title"
          className="max-h-[calc(100dvh-32px)] w-full max-w-[680px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.7px] text-[#704316]">
                Banner Preview
              </p>
              <h2
                id="banner-preview-title"
                className="mt-1 font-display text-[24px] font-bold text-[#302319]"
              >
                {banner.title}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close banner preview"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          <img
            src={banner.image}
            alt={`${banner.title} banner`}
            className="mt-4 max-h-[320px] w-full rounded-[14px] object-cover"
          />
          <p className="mt-4 text-[13px] leading-relaxed text-[#604f40]">
            {banner.description}
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-bold text-[#604f40]">
            <span className="rounded-full bg-[#fff0d6] px-3 py-1.5">
              {banner.placement}
            </span>
            <span
              className={`rounded-full px-3 py-1.5 ${
                banner.status === "Active"
                  ? "bg-[#ddf3df] text-[#2c7a43]"
                  : "bg-[#fff0c9] text-[#986619]"
              }`}
            >
              {banner.status}
            </span>
            {(banner.startDate || banner.endDate) && (
              <span>
                {banner.startDate || "No start date"} – {banner.endDate || "No end date"}
              </span>
            )}
          </div>
        </section>
      </div>
    );
  }

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.title.trim() || !form.description.trim() || !form.image) {
      setError("Enter a title and description, and choose a banner image.");
      return;
    }
    if (
      form.startDate &&
      form.endDate &&
      new Date(form.endDate) < new Date(form.startDate)
    ) {
      setError("End date must be on or after the start date.");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      description: form.description.trim(),
    });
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
        noValidate
        className="max-h-[calc(100dvh-32px)] w-full max-w-[640px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {mode === "edit" ? "Edit Banner" : "Add New Banner"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close banner form"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]"
          >
            {error}
          </p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="text-[12px] font-extrabold text-[#302319]">
            Banner Title
            <input
              name="title"
              value={form.title}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Placement
            <select
              name="placement"
              value={form.placement}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none"
            >
              {placements.map((placement) => (
                <option key={placement}>{placement}</option>
              ))}
            </select>
          </label>
          <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
            Subtitle or Description
            <textarea
              name="description"
              value={form.description}
              onChange={update}
              className="mt-1 min-h-20 w-full resize-y rounded-[10px] border border-[#e5d5c1] px-3 py-3 text-[13px] font-semibold leading-relaxed outline-none focus:border-[#a66b24]"
            />
          </label>
          <div className="sm:col-span-2">
            <CMSImagePicker
              image={form.image}
              onChange={(image) => setForm((current) => ({ ...current, image }))}
              label="Banner image"
            />
          </div>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Start Date
            <input
              type="date"
              name="startDate"
              value={form.startDate}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            End Date
            <input
              type="date"
              name="endDate"
              value={form.endDate}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
            Banner Status
            <select
              name="status"
              value={form.status}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold"
            >
              <option>Active</option>
              <option>Draft</option>
            </select>
          </label>
        </div>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-full border border-[#cba775] px-5 text-[12px] font-extrabold text-[#704316]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="min-h-11 rounded-full bg-[#704316] px-5 text-[12px] font-extrabold text-white"
          >
            {mode === "edit" ? "Save Changes" : "Add Banner"}
          </button>
        </div>
      </form>
    </div>
  );
}

function BannerDateRange({ banner }) {
  if (!banner.startDate && !banner.endDate) return <span>—</span>;
  return (
    <span className="whitespace-nowrap">
      {banner.startDate || "Any"} – {banner.endDate || "No end"}
    </span>
  );
}

function AdminCMSBannersPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedCms] = useState(readAdminCmsData);
  const [cmsData, setCmsData] = useState(loadedCms.data);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState(
    loadedCms.error ? { type: "error", text: loadedCms.error } : null,
  );
  const banners = cmsData.banners;

  const filteredBanners = useMemo(() => {
    const query = search.trim().toLowerCase();
    return banners.filter(
      (banner) =>
        (!query || banner.title.toLowerCase().includes(query)) &&
        (!statusFilter || banner.status === statusFilter),
    );
  }, [banners, search, statusFilter]);

  const persistBanners = (nextBanners, successText) => {
    const nextData = { ...cmsData, banners: nextBanners };
    if (!saveAdminCmsData(nextData)) {
      setMessage({
        type: "error",
        text: "Banners could not be saved in this browser. No changes were applied.",
      });
      return false;
    }
    setCmsData(nextData);
    setMessage({
      type: "success",
      text: `${successText} Saved in this browser only.`,
    });
    return true;
  };

  const saveBanner = (values) => {
    const isEdit = modal.mode === "edit";
    const nextBanners = isEdit
      ? banners.map((banner) =>
          banner.id === modal.banner.id
            ? { ...banner, ...values }
            : banner,
        )
      : [...banners, { ...values, id: `banner-${Date.now()}` }];
    if (persistBanners(nextBanners, isEdit ? "Banner updated." : "Banner added.")) {
      setModal(null);
    }
  };

  const deleteBanner = (banner) => {
    if (!window.confirm(`Delete the "${banner.title}" banner? This cannot be undone.`)) {
      return;
    }
    persistBanners(
      banners.filter((entry) => entry.id !== banner.id),
      "Banner deleted.",
    );
  };

  const activeCount = banners.filter((banner) => banner.status === "Active").length;
  const draftCount = banners.length - activeCount;

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Content (CMS)"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Banners"
          subtitle="Manage promotional banners and their storefront placements."
          showWelcome={false}
        />
        <div
          className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7"
          style={{ zoom: "var(--admin-content-zoom, 1)" }}
        >
          {message && (
            <p
              role={message.type === "error" ? "alert" : "status"}
              className={`mb-4 rounded-[10px] border px-3 py-2 text-[12px] font-bold ${
                message.type === "error"
                  ? "border-[#dfb1a5] bg-[#fff0ec] text-[#9a3f35]"
                  : "border-[#b8d9bd] bg-[#eef8ef] text-[#2c7a43]"
              }`}
            >
              {message.text}
            </p>
          )}
          <section className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: "Total Banners", value: banners.length, icon: ImageIcon },
              { label: "Active", value: activeCount, icon: CheckCircle2 },
              { label: "Draft", value: draftCount, icon: Clock3 },
            ].map(({ label, value, icon: Icon }) => (
              <article
                key={label}
                className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none text-[#241a11]">{value}</p>
                </div>
              </article>
            ))}
          </section>
          <section className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex h-[44px] w-full items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 sm:w-[300px]">
                  <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    aria-label="Search banners by title"
                    placeholder="Search banners..."
                    className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                  />
                </label>
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter banners by status"
                  className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#604f40]"
                >
                  <option value="">All statuses</option>
                  <option value="Active">Active</option>
                  <option value="Draft">Draft</option>
                </select>
              </div>
              <button
                type="button"
                onClick={() => setModal({ mode: "add", banner: { ...emptyBanner } })}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-5 text-[12px] font-extrabold text-white"
              >
                <Plus size={17} aria-hidden="true" />
                Add New Banner
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                    <th className="px-3 py-3">Banner</th>
                    <th className="px-2 py-3">Placement</th>
                    <th className="px-2 py-3">Status</th>
                    <th className="px-2 py-3">Schedule</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredBanners.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center">
                        <p className="text-[14px] font-extrabold text-[#302319]">
                          {banners.length === 0 ? "No banners yet" : "No banners match your filters"}
                        </p>
                        <p className="mt-1 text-[12px] text-[#786655]">
                          {banners.length === 0
                            ? "Add a banner or choose an image from the existing project assets."
                            : "Try another title or status filter."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredBanners.map((banner) => (
                      <tr
                        key={banner.id}
                        className="border-b border-[#f1e8da] last:border-b-0 hover:bg-[#fffaf4]"
                      >
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-3">
                            <img
                              src={banner.image}
                              alt=""
                              className="h-14 w-24 shrink-0 rounded-[8px] object-cover"
                            />
                            <div className="max-w-[360px]">
                              <p className="text-[12px] font-extrabold text-[#302319]">
                                {banner.title}
                              </p>
                              <p className="mt-1 line-clamp-2 text-[11px] text-[#786655]">
                                {banner.description}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-2 py-3 text-[12px] font-bold text-[#604f40]">
                          {banner.placement}
                        </td>
                        <td className="px-2 py-3">
                          <span
                            className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${
                              banner.status === "Active"
                                ? "bg-[#ddf3df] text-[#2c7a43]"
                                : "bg-[#fff0c9] text-[#986619]"
                            }`}
                          >
                            {banner.status === "Active" ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : (
                              <Clock3 size={14} aria-hidden="true" />
                            )}
                            {banner.status}
                          </span>
                        </td>
                        <td className="px-2 py-3 text-[11px] font-bold text-[#604f40]">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays size={14} aria-hidden="true" />
                            <BannerDateRange banner={banner} />
                          </span>
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setModal({ mode: "view", banner })}
                              aria-label={`View ${banner.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                            >
                              <Eye size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setModal({ mode: "edit", banner })}
                              aria-label={`Edit ${banner.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                            >
                              <Edit3 size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteBanner(banner)}
                              aria-label={`Delete ${banner.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#b24d42]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
          <p className="mt-3 text-[11px] text-[#786655]">
            Banner changes are stored in this browser only. They are not published to a backend storefront.
          </p>
        </div>
      </main>
      {modal && (
        <BannerModal
          key={modal.mode === "add" ? "banner-add" : modal.banner.id}
          mode={modal.mode}
          banner={modal.banner}
          onClose={() => setModal(null)}
          onSave={saveBanner}
        />
      )}
    </div>
  );
}

export default AdminCMSBannersPage;
