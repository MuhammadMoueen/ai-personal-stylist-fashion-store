import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Clock3,
  Edit3,
  Eye,
  FileText,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import CMSImagePicker from "../../components/admin/cms/CMSImagePicker.jsx";
import AdminCMSBannersPage from "./AdminCMSBannersPage.jsx";
import { readAdminCmsData, saveAdminCmsData } from "../../data/adminCmsData.js";

const emptyContent = {
  title: "",
  slug: "",
  description: "",
  body: "",
  featuredImage: "",
  status: "Draft",
};

function normalizePageSlug(value) {
  const trimmed = value.trim().toLowerCase();
  const slug = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return /^\/(?:[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*)?$/.test(
    slug,
  )
    ? slug
    : "";
}

function CMSModal({ mode, content, existingSlugs, onClose, onSave }) {
  const [form, setForm] = useState(() =>
    content ? { ...content } : emptyContent,
  );
  const [error, setError] = useState("");

  if (!content && mode === "preview") return null;

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = (event) => {
    event.preventDefault();
    if (!form.title.trim()) {
      setError("Title is required.");
      return;
    }
    if (!form.slug.trim()) {
      setError("URL slug is required.");
      return;
    }
    const slug = normalizePageSlug(form.slug);
    if (!slug) {
      setError("Use a valid URL slug with lowercase letters, numbers, and hyphens.");
      return;
    }
    if (!form.body.trim()) {
      setError("Main content is required.");
      return;
    }
    const duplicate = existingSlugs.some(
      (existingSlug) =>
        existingSlug.toLowerCase() === slug &&
        existingSlug !== content?.slug,
    );
    if (duplicate) {
      setError("This URL slug already exists.");
      return;
    }
    onSave({
      ...form,
      title: form.title.trim(),
      slug,
      description: form.description.trim(),
      body: form.body.trim(),
    });
  };

  if (mode === "preview") {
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
          aria-labelledby="cms-preview-title"
          className="max-h-[calc(100dvh-32px)] w-full max-w-[620px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.7px] text-[#704316]">
                Content Preview
              </p>
              <h2
                id="cms-preview-title"
                className="mt-1 font-display text-[24px] font-bold text-[#302319]"
              >
                {content.title}
              </h2>
              <p className="mt-1 text-[12px] text-[#604f40]">{content.slug}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close content preview"
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {content.featuredImage && (
            <img
              src={content.featuredImage}
              alt={`${content.title} featured`}
              className="mt-5 max-h-[220px] w-full rounded-[14px] object-cover"
            />
          )}
          {content.description && (
            <p className="mt-4 text-[13px] leading-relaxed text-[#604f40]">
              {content.description}
            </p>
          )}
          <div className="mt-5 min-h-24 whitespace-pre-wrap rounded-[14px] border border-[#eee3d5] bg-white p-5 text-[13px] leading-relaxed text-[#604f40]">
            <p className="text-[13px] leading-relaxed text-[#604f40]">
              {content.body || "No page content has been added."}
            </p>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <span
              className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${
                content.status === "Published"
                  ? "bg-[#ddf3df] text-[#2c7a43]"
                  : "bg-[#fff0c9] text-[#986619]"
              }`}
            >
              {content.status === "Published" ? (
                <CheckCircle2 size={14} aria-hidden="true" />
              ) : (
                <Clock3 size={14} aria-hidden="true" />
              )}
              {content.status}
            </span>
            <p className="text-[11px] font-bold text-[#604f40]">
              {(content.views ?? 0).toLocaleString("en-PK")} views
            </p>
          </div>
        </section>
      </div>
    );
  }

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
        className="max-h-[calc(100dvh-32px)] w-full max-w-[620px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {mode === "edit" ? "Edit Page" : "Add New Page"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close content form"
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

        <div className="mt-4 grid gap-3">
          <label className="text-[12px] font-extrabold text-[#302319]">
            Page Title
            <input
              name="title"
              value={form.title}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            URL Slug
            <input
              name="slug"
              value={form.slug}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Short Description
            <textarea
              name="description"
              value={form.description}
              onChange={update}
              className="mt-1 min-h-[72px] w-full resize-y rounded-[10px] border border-[#e5d5c1] px-3 py-3 text-[13px] font-semibold leading-relaxed outline-none focus:border-[#a66b24]"
            />
          </label>
          <label className="text-[12px] font-extrabold text-[#302319]">
            Main Content
            <textarea
              name="body"
              value={form.body}
              onChange={update}
              className="mt-1 min-h-[170px] w-full resize-y rounded-[10px] border border-[#e5d5c1] px-3 py-3 text-[13px] font-semibold leading-relaxed outline-none focus:border-[#a66b24]"
            />
          </label>
          <CMSImagePicker
            image={form.featuredImage}
            onChange={(featuredImage) =>
              setForm((current) => ({ ...current, featuredImage }))
            }
            label="Featured image"
          />
          <label className="text-[12px] font-extrabold text-[#302319]">
            Status
            <select
              name="status"
              value={form.status}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none"
            >
              <option>Published</option>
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
            {mode === "edit" ? "Save Changes" : "Add Page"}
          </button>
        </div>
      </form>
    </div>
  );
}

function CMSPagesManager() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loadedCms] = useState(readAdminCmsData);
  const [cmsData, setCmsData] = useState(loadedCms.data);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [modal, setModal] = useState(null);
  const [message, setMessage] = useState(
    loadedCms.error ? { type: "error", text: loadedCms.error } : null,
  );
  const content = cmsData.pages;

  const filteredContent = useMemo(() => {
    const query = search.trim().toLowerCase();
    return content.filter(
      (item) => {
        const matchesQuery =
          !query || item.title.toLowerCase().includes(query);
        const matchesStatus = !statusFilter || item.status === statusFilter;
        return matchesQuery && matchesStatus;
      },
    );
  }, [content, search, statusFilter]);

  const publishedCount = content.filter(
    (item) => item.status === "Published",
  ).length;
  const draftCount = content.filter((item) => item.status === "Draft").length;
  const totalViews = content.reduce((total, item) => total + item.views, 0);

  const toggleOne = (id) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected =
        filteredContent.length > 0 &&
        filteredContent.every((item) => next.has(item.id));
      filteredContent.forEach((item) => {
        if (allSelected) next.delete(item.id);
        else next.add(item.id);
      });
      return next;
    });
  };

  const persistPages = (nextPages, successText) => {
    const nextData = { ...cmsData, pages: nextPages };
    if (!saveAdminCmsData(nextData)) {
      setMessage({
        type: "error",
        text: "Pages could not be saved in this browser. No changes were applied.",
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

  const saveContent = (values) => {
    const updated = new Date().toLocaleString("en-PK");
    let nextPages;
    if (modal.mode === "edit") {
      nextPages = content.map((item) =>
          item.id === modal.content.id
            ? {
                ...item,
                ...values,
                updated,
              }
            : item,
        );
    } else {
      nextPages = [
        ...content,
        {
          ...values,
          id: `page-${Date.now()}`,
          updated,
          views: 0,
        },
      ];
    }
    if (persistPages(nextPages, modal.mode === "edit" ? "Page updated." : "Page added.")) {
      setModal(null);
    }
  };

  const deleteContent = (item) => {
    if (!window.confirm(`Delete the "${item.title}" page? This cannot be undone.`)) return;
    const nextPages = content.filter((entry) => entry.id !== item.id);
    if (!persistPages(nextPages, "Page deleted.")) return;
    setSelectedIds((current) => {
      const next = new Set(current);
      next.delete(item.id);
      return next;
    });
  };

  const allDisplayedSelected =
    filteredContent.length > 0 &&
    filteredContent.every((item) => selectedIds.has(item.id));

  const cards = [
    { label: "Total Pages", value: content.length, icon: FileText },
    { label: "Published", value: publishedCount, icon: CheckCircle2 },
    { label: "Draft", value: draftCount, icon: Clock3 },
    { label: "Total Views", value: totalViews.toLocaleString("en-PK"), icon: Eye },
  ];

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
          title="Pages"
          subtitle="Create, edit, preview, and publish storefront pages."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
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
          <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {cards.map(({ label, value, icon: Icon }) => (
              <article
                key={label}
                className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
                  <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                  <p className="mt-1 text-[22px] font-extrabold leading-none text-[#241a11]">{value}</p>
                </div>
              </article>
            ))}
          </section>

          <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex h-[44px] w-full items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 sm:max-w-[430px]">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search pages by title"
                  placeholder="Search pages by title..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <select
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value)}
                  aria-label="Filter pages by status"
                  className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#604f40]"
                >
                  <option value="">All statuses</option>
                  <option value="Published">Published</option>
                  <option value="Draft">Draft</option>
                </select>
                <button
                  type="button"
                  onClick={() =>
                    setModal({ mode: "add", content: { ...emptyContent } })
                  }
                  className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-5 text-[12px] font-extrabold text-white"
                >
                  <Plus size={17} aria-hidden="true" />
                  Add New Page
                </button>
              </div>
            </div>

            {selectedIds.size > 0 && (
              <p className="mb-3 rounded-[9px] border border-[#eadbc7] bg-[#fff3df] px-3 py-2 text-[12px] font-bold text-[#704316]">
                {selectedIds.size} page{selectedIds.size === 1 ? "" : "s"} selected
              </p>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                    <th className="w-[48px] px-3 py-3">
                      <input
                        type="checkbox"
                        checked={allDisplayedSelected}
                        onChange={toggleAll}
                        aria-label="Select all displayed pages"
                        className="h-4 w-4 accent-[#704316]"
                      />
                    </th>
                    <th className="px-2 py-3">Title</th>
                    <th className="px-2 py-3">URL (Slug)</th>
                    <th className="px-2 py-3">Status</th>
                    <th className="px-2 py-3">Last Updated</th>
                    <th className="px-2 py-3">Views</th>
                    <th className="px-3 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredContent.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-12 text-center">
                        <p className="text-[14px] font-extrabold text-[#302319]">
                          {content.length === 0 ? "No pages yet" : "No pages match your filters"}
                        </p>
                        <p className="mt-1 text-[12px] text-[#786655]">
                          {content.length === 0
                            ? "Add a page to start managing your storefront content."
                            : "Try another title or status filter."}
                        </p>
                      </td>
                    </tr>
                  ) : filteredContent.map((item) => {
                    const selected = selectedIds.has(item.id);
                    return (
                      <tr
                        key={item.id}
                        className={`border-b border-[#f1e8da] last:border-b-0 ${
                          selected ? "bg-[#fff5e5]" : "hover:bg-[#fffaf4]"
                        }`}
                      >
                        <td className="px-3 py-3">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleOne(item.id)}
                            aria-label={`Select page ${item.title}`}
                            className="h-4 w-4 accent-[#704316]"
                          />
                        </td>
                        <td className="px-2 py-3">
                          <div className="flex items-center gap-3">
                            {item.featuredImage ? (
                              <img
                                src={item.featuredImage}
                                alt=""
                                className="h-10 w-10 shrink-0 rounded-full object-cover"
                              />
                            ) : (
                              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
                                <FileText size={20} strokeWidth={1.8} aria-hidden="true" />
                              </span>
                            )}
                            <span className="text-[12px] font-extrabold text-[#302319]">
                              {item.title}
                            </span>
                          </div>
                        </td>
                        <td className="px-2 py-3 text-[12px] font-bold text-[#604f40]">
                          {item.slug}
                        </td>
                        <td className="px-2 py-3">
                          <span
                            className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${
                              item.status === "Published"
                                ? "bg-[#ddf3df] text-[#2c7a43]"
                                : "bg-[#fff0c9] text-[#986619]"
                            }`}
                          >
                            {item.status === "Published" ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : (
                              <Clock3 size={14} aria-hidden="true" />
                            )}
                            {item.status}
                          </span>
                        </td>
                        <td className="px-2 py-3 whitespace-nowrap text-[11px] font-bold text-[#604f40]">
                          {item.updated}
                        </td>
                        <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">
                          {(item.views ?? 0).toLocaleString("en-PK")}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ mode: "preview", content: item })
                              }
                              aria-label={`View ${item.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                            >
                              <Eye size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ mode: "edit", content: item })
                              }
                              aria-label={`Edit ${item.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                            >
                              <Edit3 size={15} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteContent(item)}
                              aria-label={`Delete ${item.title}`}
                              className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#b24d42]"
                            >
                              <Trash2 size={15} aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {modal && (
        <CMSModal
          key={modal.mode === "add" ? "cms-add" : modal.content.id}
          mode={modal.mode}
          content={modal.content}
          existingSlugs={content.map((item) => item.slug)}
          onClose={() => setModal(null)}
          onSave={saveContent}
        />
      )}
    </div>
  );
}

function AdminCMSPage() {
  const { section } = useParams();
  const navigate = useNavigate();
  const validSection = section === "banners" || section === "pages";

  useEffect(() => {
    if (!validSection) {
      navigate("/admin/cms/pages", { replace: true });
    }
  }, [navigate, validSection]);

  if (section === "banners") return <AdminCMSBannersPage />;
  return <CMSPagesManager />;
}

export default AdminCMSPage;
