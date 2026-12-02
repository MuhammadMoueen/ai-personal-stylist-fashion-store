import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Search, Upload } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import ProductSummaryCards from "../../components/admin/products/ProductSummaryCards.jsx";
import ProductsTable from "../../components/admin/products/ProductsTable.jsx";
import ProductFormModal from "../../components/admin/products/ProductFormModal.jsx";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

const PAGE_SIZE = 10;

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

function mapCatalogProduct(product) {
  const stock = product.variants?.length
    ? product.variants.reduce(
        (total, variant) =>
          total + (variant.is_active ? Number(variant.stock_quantity || 0) : 0),
        0,
      )
    : Number(product.stock_quantity || 0);
  return {
    ...product,
    category: product.category?.name || "Uncategorized",
    categoryId: product.category?.id || "",
    price: Number(product.regular_price || 0),
    salePrice: product.sale_price ?? "",
    stock,
    status: product.status === "draft"
      ? "Draft"
      : product.status === "archived"
        ? "Archived"
        : product.stock_is_tracked && stock === 0
          ? "Out of Stock"
          : "Published",
    created: product.created_at
      ? new Date(product.created_at).toLocaleDateString()
      : "",
    image: resolveMediaUrl(product.images?.[0]?.image),
  };
}

function parseCsvLine(line) {
  const values = [];
  let value = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const character = line[index];
    if (character === '"' && line[index + 1] === '"') {
      value += '"';
      index += 1;
    } else if (character === '"') {
      quoted = !quoted;
    } else if (character === "," && !quoted) {
      values.push(value.trim());
      value = "";
    } else {
      value += character;
    }
  }
  values.push(value.trim());
  return values;
}

function getApiStatus(status) {
  if (status === "Draft") return "draft";
  if (status === "Archived") return "archived";
  return "active";
}

function makeProductPayload(values) {
  return {
    name: values.name.trim(),
    description: values.description.trim(),
    sku: values.sku.trim(),
    regular_price: values.price,
    sale_price: values.salePrice,
    category: values.categoryId ? Number(values.categoryId) : null,
    collections: (values.collectionIds || []).map(Number),
    colors: values.colors || [],
    sizes: values.sizes || [],
    stock_quantity: values.stock,
    stock_is_tracked: Boolean(values.stock_is_tracked),
    is_featured: Boolean(values.is_featured),
    featured_position: Number(values.featured_position || 100),
    status: getApiStatus(values.status),
    variants: (values.variants || []).map((variant) => ({
      ...(variant.id ? { id: variant.id } : {}),
      size: variant.size || "",
      color: variant.color || "",
      sku: variant.sku.trim(),
      stock_quantity: variant.stock_quantity,
      additional_price: variant.additional_price,
      is_active: Boolean(variant.is_active),
      image_id: variant.imageId ? Number(variant.imageId) : null,
    })),
  };
}

function AdminProductsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [collections, setCollections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const importInputRef = useRef(null);

  const refreshCatalog = useCallback(async (signal) => {
    const [catalogProducts, catalogCategories, catalogCollections] = await Promise.all([
      fetchAll("/products/", signal),
      fetchAll("/categories/?is_active=true", signal),
      fetchAll("/collections/?is_active=true", signal),
    ]);
    setProducts(catalogProducts.map(mapCatalogProduct));
    setCategories(catalogCategories);
    setCollections(catalogCollections);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const loadCatalog = async () => {
      try {
        const [catalogProducts, catalogCategories, catalogCollections] =
          await Promise.all([
          fetchAll("/products/", controller.signal),
          fetchAll("/categories/?is_active=true", controller.signal),
          fetchAll("/collections/?is_active=true", controller.signal),
        ]);
        if (controller.signal.aborted) return;
        setProducts(catalogProducts.map(mapCatalogProduct));
        setCategories(catalogCategories);
        setCollections(catalogCollections);
        setPageError("");
      } catch (error) {
        if (!controller.signal.aborted) setPageError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    void loadCatalog();
    return () => controller.abort();
  }, []);

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return products.filter((product) => {
      const matchesSearch =
        !query ||
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.category.toLowerCase().includes(query);
      const matchesCategory =
        categoryFilter === "All Categories" ||
        product.category === categoryFilter;
      const matchesStatus =
        statusFilter === "All Status" ||
        product.status === statusFilter;
      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [products, search, categoryFilter, statusFilter]);
  const categoryOptions = useMemo(
    () => [...new Set(products.map((product) => product.category))],
    [products],
  );

  const totalPages = Math.max(
    1,
    Math.ceil(filteredProducts.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const pageProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const startIndex =
    filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredProducts.length);

  const resetFilters = () => setCurrentPage(1);

  const toggleOne = (productId) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(productId)) next.delete(productId);
      else next.add(productId);
      return next;
    });
  };

  const toggleAll = (displayedProducts) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = displayedProducts.every((product) =>
        next.has(product.id),
      );
      displayedProducts.forEach((product) => {
        if (allSelected) next.delete(product.id);
        else next.add(product.id);
      });
      return next;
    });
  };

  const openAdd = () => {
    setEditingProduct(null);
    setFormOpen(true);
  };

  const openEdit = (product) => {
    setEditingProduct(product);
    setFormOpen(true);
  };

  const saveProduct = (values) => {
    setIsSaving(true);
    setPageError("");
    setFeedback("");
    const save = async () => {
      const payload = makeProductPayload(values);
      const saved = editingProduct
        ? await apiRequest(`/products/${encodeURIComponent(editingProduct.slug)}/`, {
            method: "PUT",
            body: payload,
          })
        : await apiRequest("/products/", { method: "POST", body: payload });

      let uploadError = "";
      if (values.imageFile) {
        const body = new FormData();
        body.append("image", values.imageFile);
        body.append("alt_text", `${values.name.trim()} product image`);
        body.append("position", String(editingProduct?.images?.length || 0));
        try {
          await apiRequest(
            `/products/${encodeURIComponent(saved.slug)}/images/`,
            { method: "POST", body },
          );
        } catch (error) {
          uploadError = error.message;
        }
      }

      let refreshError = "";
      try {
        await refreshCatalog();
      } catch (error) {
        refreshError = error.message;
      }
      setFormOpen(false);
      setEditingProduct(null);
      if (uploadError || refreshError) {
        const messages = [];
        if (uploadError) messages.push(`image upload failed: ${uploadError}`);
        if (refreshError) messages.push(`catalog refresh failed: ${refreshError}`);
        setPageError(`Product saved, but ${messages.join("; ")}.`);
      } else {
        setFeedback(`${values.name.trim()} ${editingProduct ? "updated" : "added"} successfully.`);
      }
    };
    save()
      .catch((error) => setPageError(error.message))
      .finally(() => setIsSaving(false));
  };

  const duplicateProduct = (product) => {
    const suffix = Date.now().toString();
    const payload = {
      name: `${product.name} Copy`,
      description: product.description,
      sku: `${product.sku}-${suffix}`.slice(0, 80),
      regular_price: product.regular_price,
      sale_price: product.sale_price,
      category: product.categoryId || null,
      colors: product.colors || [],
      sizes: product.sizes || [],
      stock_quantity: product.stock,
      is_featured: false,
      status: getApiStatus(product.status),
      variants: (product.variants || []).map((variant, index) => ({
        size: variant.size,
        color: variant.color,
        sku: `${variant.sku}-${suffix}-${index}`.slice(0, 100),
        stock_quantity: variant.stock_quantity,
        additional_price: variant.additional_price,
        is_active: variant.is_active,
      })),
    };
    apiRequest("/products/", { method: "POST", body: payload })
      .then(() => refreshCatalog())
      .then(() => setFeedback(`${product.name} duplicated in the catalog.`))
      .catch((error) => setPageError(error.message));
  };

  const deleteProduct = (product) => {
    if (!window.confirm(`Delete ${product.name}?`)) return;
    apiRequest(`/products/${encodeURIComponent(product.slug)}/`, {
      method: "DELETE",
    })
      .then(() => refreshCatalog())
      .then(() => setFeedback(`${product.name} deleted from the catalog.`))
      .catch((error) => setPageError(error.message));
  };

  const handleImport = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      setFeedback("Invalid import: choose a CSV file.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result ?? "");
        const lines = text.split(/\r?\n/).filter((line) => line.trim());
        if (lines.length < 2) throw new Error("The CSV contains no product rows.");

        const headers = parseCsvLine(lines[0]).map((header) =>
          header.toLowerCase().replaceAll(/[\s_-]+/g, ""),
        );
        const required = ["name", "sku", "category", "price", "stock"];
        if (required.some((field) => !headers.includes(field))) {
          throw new Error(
            "CSV needs name, SKU, category, price, and stock columns.",
          );
        }

        const imported = lines.slice(1).map((line, index) => {
          const values = parseCsvLine(line);
          const row = Object.fromEntries(
            headers.map((header, columnIndex) => [
              header,
              values[columnIndex]?.trim() ?? "",
            ]),
          );
          const price = Number(row.price);
          const stock = Number(row.stock);
          if (
            !row.name ||
            !row.sku ||
            !row.category ||
            !Number.isFinite(price) ||
            price < 0 ||
            !Number.isInteger(stock) ||
            stock < 0
          ) {
            throw new Error(`Invalid product data in CSV row ${index + 2}.`);
          }
          return {
            name: row.name,
            description: row.description || "Imported Product",
            sku: row.sku,
            categoryName: row.category,
            category: categories.find(
              (category) => category.name.toLowerCase() === row.category.toLowerCase(),
            )?.id,
            regular_price: price,
            sale_price: null,
            stock,
            status:
              row.status === "Draft" ||
              row.status === "Archived"
                ? row.status
                : "Published",
          };
        });

        const missingCategory = imported.find((product) => !product.category);
        if (missingCategory) {
          throw new Error(`Create or select the "${missingCategory.categoryName}" category before importing.`);
        }
        const importRows = async () => {
          let importedCount = 0;
          for (const product of imported) {
            await apiRequest("/products/", {
              method: "POST",
              body: {
                name: product.name,
                description: product.description,
                sku: product.sku,
                regular_price: product.regular_price,
                sale_price: product.sale_price,
                category: product.category,
                colors: [],
                sizes: [],
                stock_quantity: product.stock,
                is_featured: false,
                status: getApiStatus(product.status),
              },
            });
            importedCount += 1;
          }
          await refreshCatalog();
          setFeedback(`${importedCount} products imported successfully.`);
        };
        importRows().catch((error) => {
          setPageError(`Import stopped after some rows may have been saved: ${error.message}`);
        });
      } catch (error) {
        setPageError(error instanceof Error ? error.message : "Invalid CSV import.");
      }
    };
    reader.readAsText(file);
    event.target.value = "";
  };

  const pageNumbers = [];
  if (totalPages <= 5) {
    for (let page = 1; page <= totalPages; page += 1) pageNumbers.push(page);
  } else {
    pageNumbers.push(1);
    if (safePage > 3) pageNumbers.push("left-ellipsis");
    for (
      let page = Math.max(2, safePage - 1);
      page <= Math.min(totalPages - 1, safePage + 1);
      page += 1
    ) {
      pageNumbers.push(page);
    }
    if (safePage < totalPages - 2) pageNumbers.push("right-ellipsis");
    pageNumbers.push(totalPages);
  }

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Products"
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Products"
          subtitle="Add, manage, and organize your store products."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {pageError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              {pageError}
            </p>
          )}
          {feedback && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-[10px] border border-[#dfc89e] bg-[#fff3dc] px-4 py-3 text-[12px] font-bold text-[#704316]"
            >
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")}>Close</button>
            </div>
          )}

          <ProductSummaryCards products={products} categories={categories} />

          <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
            <div className="grid gap-2 md:grid-cols-[minmax(220px,1fr)_150px_150px_auto_auto]">
              <label className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    resetFilters();
                  }}
                  placeholder="Search products by name, SKU, or category..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <select
                value={categoryFilter}
                onChange={(event) => {
                  setCategoryFilter(event.target.value);
                  resetFilters();
                }}
                aria-label="Filter by category"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
              >
                {["All Categories", ...categoryOptions].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  resetFilters();
                }}
                aria-label="Filter by product status"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
              >
                {["All Status", "Published", "Draft", "Archived", "Out of Stock"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <input
                ref={importInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                disabled={isLoading}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-4 text-[12px] font-extrabold text-[#704316]"
              >
                <Upload size={17} aria-hidden="true" />
                Import
              </button>
              <button
                type="button"
                onClick={openAdd}
                disabled={isLoading || isSaving}
                className="flex h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-[9px] bg-[#704316] px-4 text-[12px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="text-[18px]" aria-hidden="true">+</span>
                Add Product
              </button>
            </div>

            {selectedIds.size > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-[9px] border border-[#eadbc7] bg-[#fff3df] px-3 py-2">
                <p className="text-[12px] font-bold text-[#704316]">
                  {selectedIds.size} product{selectedIds.size === 1 ? "" : "s"} selected
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-[12px] font-bold text-[#704316] underline"
                >
                  Clear selection
                </button>
              </div>
            )}

            {isLoading ? (
              <p className="px-3 py-8 text-center text-[12px] text-[#796754]">Loading catalog products...</p>
            ) : products.length ? (
              <ProductsTable
                products={pageProducts}
                selectedIds={selectedIds}
                onToggleOne={toggleOne}
                onToggleAll={toggleAll}
                onEdit={openEdit}
                onDuplicate={duplicateProduct}
                onDelete={deleteProduct}
              />
            ) : (
              <p className="px-3 py-8 text-center text-[12px] text-[#796754]">No catalog products are available.</p>
            )}

            <footer className="flex flex-col gap-3 border-t border-[#eee5d7] px-1 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] font-bold text-[#604f40]">
                Showing {startIndex} - {endIndex} of {filteredProducts.length} products
              </p>
              <nav className="flex items-center gap-1" aria-label="Products pagination">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40"
                  aria-label="Previous page"
                >
                  ‹
                </button>
                {pageNumbers.map((page, index) =>
                  typeof page === "number" ? (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`grid h-9 w-9 place-items-center rounded-[7px] text-[12px] font-extrabold ${
                        safePage === page
                          ? "bg-[#704316] text-white"
                          : "border border-[#eadbc7]"
                      }`}
                    >
                      {page}
                    </button>
                  ) : (
                    <span key={`${page}-${index}`} className="grid h-9 w-7 place-items-center text-[12px]">…</span>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40"
                  aria-label="Next page"
                >
                  ›
                </button>
              </nav>
            </footer>
          </section>
        </div>
      </main>

      <ProductFormModal
        key={editingProduct?.id ?? "add-product"}
        open={formOpen}
        product={editingProduct}
        categories={categories}
        collections={collections}
        isSaving={isSaving}
        onClose={() => {
          setFormOpen(false);
          setEditingProduct(null);
        }}
        onSave={saveProduct}
      />
    </div>
  );
}

export default AdminProductsPage;
