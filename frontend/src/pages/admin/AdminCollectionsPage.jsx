import { useCallback, useEffect, useMemo, useState } from "react";
import { Edit3, ImagePlus, Plus, Search, X } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

async function fetchAll(path, signal) {
  const results = [];
  const visited = new Set();
  let next = path;

  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      results.push(...page);
      break;
    }
    results.push(...(page.results || []));
    next = page.next;
  }

  return results;
}

function CollectionEditor({ collection, products, isSaving, onClose, onSave }) {
  const [name, setName] = useState(collection?.name || "");
  const [description, setDescription] = useState(collection?.description || "");
  const [isActive, setIsActive] = useState(collection?.is_active ?? true);
  const [selectedProductIds, setSelectedProductIds] = useState(
    () => new Set((collection?.product_ids || []).map(Number)),
  );
  const [bannerFile, setBannerFile] = useState(null);
  const [productSearch, setProductSearch] = useState("");
  const [error, setError] = useState("");

  const visibleProducts = useMemo(() => {
    const query = productSearch.trim().toLocaleLowerCase();
    return products.filter(
      (product) =>
        !query ||
        product.name.toLocaleLowerCase().includes(query) ||
        product.sku.toLocaleLowerCase().includes(query),
    );
  }, [products, productSearch]);

  const toggleProduct = (productId) => {
    setSelectedProductIds((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    if (!name.trim()) {
      setError("Collection name is required.");
      return;
    }

    const saved = await onSave({
      name: name.trim(),
      description: description.trim(),
      isActive,
      productIds: [...selectedProductIds],
      bannerFile,
    });
    if (!saved) setError("The collection could not be saved. Check the message on the page.");
  };

  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-3 sm:p-5"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isSaving) onClose();
      }}
    >
      <form
        onSubmit={submit}
        className="max-h-[calc(100dvh-24px)] w-full max-w-[760px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-4 shadow-[0_24px_70px_rgba(35,19,7,.32)] sm:max-h-[calc(100dvh-40px)] sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.7px] text-[#704316]">
              Storefront collections
            </p>
            <h2 className="mt-1 font-display text-[23px] font-bold text-[#302319]">
              {collection ? "Edit Collection" : "Add Collection"}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Close collection form"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#eadbc8] text-[#604a36] disabled:opacity-50"
          >
            <X size={17} aria-hidden="true" />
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
            Collection name
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              maxLength={150}
              required
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
            />
          </label>
          <label className="flex items-end gap-2 pb-2 text-[12px] font-bold text-[#604a36]">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 accent-[#704316]"
            />
            Show this collection on the storefront
          </label>
          <label className="text-[12px] font-extrabold text-[#302319] sm:col-span-2">
            Description
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={3}
              className="mt-1 w-full resize-y rounded-[10px] border border-[#e5d5c1] bg-white px-3 py-2.5 text-[13px] font-semibold leading-relaxed outline-none focus:border-[#a66b24]"
            />
          </label>
          <div className="sm:col-span-2">
            <label className="block text-[12px] font-extrabold text-[#302319]">
              Collection banner
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setBannerFile(event.target.files?.[0] || null)}
                className="mt-1 block w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 py-2 text-[12px] font-semibold"
              />
            </label>
            {collection?.banner && (
              <div className="mt-2 flex items-center gap-3">
                <img
                  src={resolveMediaUrl(collection.banner)}
                  alt={`${collection.name} current banner`}
                  className="h-14 w-24 rounded-[8px] object-cover"
                />
                <span className="text-[11px] text-[#786655]">
                  {bannerFile ? bannerFile.name : "Current banner"}
                </span>
              </div>
            )}
            {bannerFile && !collection?.banner && (
              <p className="mt-2 text-[11px] text-[#786655]">{bannerFile.name}</p>
            )}
            <p className="mt-1 text-[10px] text-[#786655]">
              JPG, PNG, or WebP; maximum 5 MB.
            </p>
          </div>
        </div>

        <fieldset className="mt-4 rounded-[12px] border border-[#eadbc8] bg-white/70 p-3">
          <legend className="px-1 text-[12px] font-extrabold text-[#302319]">
            Assign products ({selectedProductIds.size} selected)
          </legend>
          <label className="mb-2 flex h-10 items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
            <Search size={16} className="shrink-0 text-[#604f40]" aria-hidden="true" />
            <input
              type="search"
              value={productSearch}
              onChange={(event) => setProductSearch(event.target.value)}
              aria-label="Search products to assign"
              placeholder="Search products by name or SKU..."
              className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
            />
          </label>
          <div className="max-h-60 overflow-y-auto rounded-[9px] border border-[#f1e8da] bg-white">
            {visibleProducts.length === 0 ? (
              <p className="px-3 py-6 text-center text-[12px] text-[#786655]">
                No products match this search.
              </p>
            ) : (
              visibleProducts.map((product) => (
                <label
                  key={product.id}
                  className="flex cursor-pointer items-center gap-3 border-b border-[#f1e8da] px-3 py-2.5 last:border-0 hover:bg-[#fffaf4]"
                >
                  <input
                    type="checkbox"
                    checked={selectedProductIds.has(product.id)}
                    onChange={() => toggleProduct(product.id)}
                    className="h-4 w-4 shrink-0 accent-[#704316]"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[12px] font-bold text-[#302319]">
                      {product.name}
                    </span>
                    <span className="mt-0.5 block text-[10px] text-[#786655]">
                      SKU {product.sku} · {product.status}
                    </span>
                  </span>
                </label>
              ))
            )}
          </div>
        </fieldset>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-11 rounded-full border border-[#cba775] px-5 text-[12px] font-extrabold text-[#704316] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSaving}
            className="min-h-11 rounded-full bg-[#704316] px-5 text-[12px] font-extrabold text-white disabled:cursor-wait disabled:opacity-70"
          >
            {isSaving ? "Saving..." : "Save Collection"}
          </button>
        </div>
      </form>
    </div>
  );
}

function AdminCollectionsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collections, setCollections] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [pageError, setPageError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [editingCollection, setEditingCollection] = useState(null);
  const [formOpen, setFormOpen] = useState(false);

  const loadCatalog = useCallback(async (signal) => {
    const [collectionResults, productResults] = await Promise.all([
      fetchAll("/collections/", signal),
      fetchAll("/products/", signal),
    ]);
    setCollections(collectionResults);
    setProducts(productResults);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        await loadCatalog(controller.signal);
        if (!controller.signal.aborted) setPageError("");
      } catch (error) {
        if (!controller.signal.aborted) setPageError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    void load();
    return () => controller.abort();
  }, [loadCatalog]);

  const filteredCollections = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    return collections.filter(
      (collection) =>
        !query ||
        collection.name.toLocaleLowerCase().includes(query) ||
        collection.slug.toLocaleLowerCase().includes(query),
    );
  }, [collections, search]);

  const activeCount = collections.filter((collection) => collection.is_active).length;
  const assignedProductCount = collections.reduce(
    (total, collection) => total + (collection.product_ids?.length || 0),
    0,
  );

  const saveCollection = async (values) => {
    setIsSaving(true);
    setFeedback(null);
    const body = new FormData();
    body.append("name", values.name);
    body.append("description", values.description);
    body.append("is_active", String(values.isActive));
    values.productIds.forEach((productId) =>
      body.append("product_ids", String(productId)),
    );
    if (values.productIds.length === 0) body.append("product_ids", "");
    if (values.bannerFile) body.append("banner", values.bannerFile);

    const isEdit = Boolean(editingCollection);
    const path = isEdit
      ? `/collections/${encodeURIComponent(editingCollection.slug)}/`
      : "/collections/";

    try {
      await apiRequest(path, {
        method: isEdit ? "PATCH" : "POST",
        body,
      });
      await loadCatalog();
      setFeedback({
        type: "success",
        text: isEdit ? "Collection updated." : "Collection created.",
      });
      setFormOpen(false);
      setEditingCollection(null);
      return true;
    } catch (error) {
      setFeedback({ type: "error", text: error.message });
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const closeForm = () => {
    if (isSaving) return;
    setFormOpen(false);
    setEditingCollection(null);
  };

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Collections"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Collections"
          subtitle="Assign existing products to the storefront collections."
          showWelcome={false}
        />
        <div
          className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7"
          style={{ zoom: "var(--admin-content-zoom, 1)" }}
        >
          {feedback && (
            <p
              role={feedback.type === "error" ? "alert" : "status"}
              className={`mb-4 rounded-[10px] border px-3 py-2 text-[12px] font-bold ${
                feedback.type === "error"
                  ? "border-[#dfb1a5] bg-[#fff0ec] text-[#9a3f35]"
                  : "border-[#b8d9bd] bg-[#eef8ef] text-[#2c7a43]"
              }`}
            >
              {feedback.text}
            </p>
          )}
          {pageError && (
            <p
              role="alert"
              className="mb-4 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]"
            >
              {pageError}
            </p>
          )}

          <section className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: "Total Collections", value: collections.length },
              { label: "Active Collections", value: activeCount },
              { label: "Product Assignments", value: assignedProductCount },
            ].map(({ label, value }) => (
              <article
                key={label}
                className="min-h-[84px] rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4 py-4"
              >
                <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                <p className="mt-2 text-[22px] font-extrabold leading-none text-[#241a11]">
                  {value}
                </p>
              </article>
            ))}
          </section>

          <section className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3">
            <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <label className="flex h-[44px] w-full items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 sm:max-w-[430px]">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search collections"
                  placeholder="Search collections..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setEditingCollection(null);
                  setFormOpen(true);
                }}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-5 text-[12px] font-extrabold text-white"
              >
                <Plus size={17} aria-hidden="true" />
                Add Collection
              </button>
            </div>

            {isLoading ? (
              <p role="status" className="py-12 text-center text-sm text-[#786655]">
                Loading collections...
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                      <th className="px-3 py-3">Collection</th>
                      <th className="px-2 py-3">Products</th>
                      <th className="px-2 py-3">Visibility</th>
                      <th className="px-2 py-3">Banner</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCollections.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="px-4 py-12 text-center">
                          <p className="text-[14px] font-extrabold text-[#302319]">
                            {collections.length
                              ? "No collections match your search."
                              : "No collections have been created yet."}
                          </p>
                        </td>
                      </tr>
                    ) : (
                      filteredCollections.map((collection) => (
                        <tr
                          key={collection.id}
                          className="border-b border-[#f1e8da] last:border-0 hover:bg-[#fffaf4]"
                        >
                          <td className="px-3 py-3">
                            <p className="text-[12px] font-extrabold text-[#302319]">
                              {collection.name}
                            </p>
                            <p className="mt-1 text-[10px] text-[#786655]">
                              /{collection.slug}
                            </p>
                          </td>
                          <td className="px-2 py-3 text-[12px] font-bold text-[#604f40]">
                            {collection.product_ids?.length || 0}
                          </td>
                          <td className="px-2 py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
                                collection.is_active
                                  ? "bg-[#ddf3df] text-[#2c7a43]"
                                  : "bg-[#f0e9df] text-[#796754]"
                              }`}
                            >
                              {collection.is_active ? "Active" : "Hidden"}
                            </span>
                          </td>
                          <td className="px-2 py-3">
                            {collection.banner ? (
                              <img
                                src={resolveMediaUrl(collection.banner)}
                                alt=""
                                className="h-12 w-20 rounded-[7px] object-cover"
                              />
                            ) : (
                              <span
                                aria-label="No uploaded banner"
                                className="grid h-12 w-20 place-items-center rounded-[7px] bg-[#f4eadc] text-[#a66b24]"
                              >
                                <ImagePlus size={18} aria-hidden="true" />
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingCollection(collection);
                                  setFormOpen(true);
                                }}
                                aria-label={`Edit ${collection.name}`}
                                className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                              >
                                <Edit3 size={15} aria-hidden="true" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </main>

      {formOpen && (
        <CollectionEditor
          key={editingCollection?.id || "new"}
          collection={editingCollection}
          products={products}
          isSaving={isSaving}
          onClose={closeForm}
          onSave={saveCollection}
        />
      )}
    </div>
  );
}

export default AdminCollectionsPage;
