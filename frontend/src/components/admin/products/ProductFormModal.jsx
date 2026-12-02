import { useEffect, useRef, useState } from "react";
import { ImagePlus, X } from "lucide-react";

const emptyProduct = {
  name: "",
  description: "",
  sku: "",
  categoryId: "",
  collectionIds: [],
  price: "",
  salePrice: "",
  stock: "",
  stock_is_tracked: true,
  is_featured: false,
  featured_position: 100,
  status: "Published",
  image: "",
  imageFile: null,
  colorsText: "",
  sizesText: "",
  variants: [],
};

function ProductFormModal({
  open,
  product,
  categories = [],
  collections = [],
  isSaving = false,
  onClose,
  onSave,
}) {
  const [form, setForm] = useState(() =>
    product
      ? {
          ...product,
          categoryId: String(product.categoryId || ""),
          collectionIds: (product.collections || []).map((collection) =>
            String(collection.id),
          ),
          colorsText: (product.colors || []).join(", "),
          sizesText: (product.sizes || []).join(", "),
          variants: (product.variants || []).map((variant) => ({
            ...variant,
            imageId: String(variant.image?.id || variant.image_id || ""),
          })),
        }
      : {
          ...emptyProduct,
          categoryId: String(categories[0]?.id || ""),
        },
  );
  const [error, setError] = useState("");
  const [previewUrl, setPreviewUrl] = useState(() =>
    product?.image ?? "",
  );
  const previewUrlRef = useRef("");

  useEffect(
    () => () => {
      if (previewUrlRef.current?.startsWith("blob:")) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    },
    [],
  );

  if (!open) return null;

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const toggleCollection = (collectionId) => {
    const id = String(collectionId);
    setForm((current) => ({
      ...current,
      collectionIds: current.collectionIds.includes(id)
        ? current.collectionIds.filter((selectedId) => selectedId !== id)
        : [...current.collectionIds, id],
    }));
  };

  const handleImage = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Choose a JPG, PNG, or WEBP product image.");
      event.target.value = "";
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Product image must be smaller than 5 MB.");
      event.target.value = "";
      return;
    }
    if (previewUrlRef.current?.startsWith("blob:")) {
      URL.revokeObjectURL(previewUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    previewUrlRef.current = url;
    setPreviewUrl(url);
    setForm((current) => ({ ...current, image: url, imageFile: file }));
  };

  const updateVariant = (index, patch) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.map((variant, variantIndex) =>
        variantIndex === index ? { ...variant, ...patch } : variant,
      ),
    }));
  };

  const addVariant = () => {
    setForm((current) => ({
      ...current,
      variants: [
        ...current.variants,
        {
          size: "",
          color: "",
          sku: `VAR-${Date.now()}`,
          stock_quantity: "0",
          additional_price: "0",
          is_active: true,
          imageId: "",
        },
      ],
    }));
  };

  const removeVariant = (index) => {
    setForm((current) => ({
      ...current,
      variants: current.variants.flatMap((variant, variantIndex) => {
        if (variantIndex !== index) return [variant];
        return variant.id ? [{ ...variant, is_active: false }] : [];
      }),
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (
      !form.name.trim() ||
      !form.description.trim() ||
      !form.sku.trim() ||
      String(form.price).trim() === "" ||
      String(form.stock).trim() === ""
    ) {
      setError("Complete all required product fields.");
      return;
    }
    const price = Number(form.price);
    const stock =
      !form.stock_is_tracked && String(form.stock).trim() === ""
        ? 0
        : Number(form.stock);
    if (!Number.isFinite(price) || price < 0) {
      setError("Price must be a valid positive number.");
      return;
    }
    const salePrice = String(form.salePrice).trim() === ""
      ? null
      : Number(form.salePrice);
    if (
      salePrice !== null &&
      (!Number.isFinite(salePrice) || salePrice < 0 || salePrice > price)
    ) {
      setError("Sale price must be non-negative and cannot exceed the regular price.");
      return;
    }
    if (    !Number.isInteger(stock) || stock < 0) {
      setError("Stock must be a valid whole number.");
      return;
    }
    const variants = form.variants.map((variant) => ({
      ...variant,
      stock_quantity: Number(variant.stock_quantity),
      additional_price: Number(variant.additional_price),
      image_id: variant.imageId ? Number(variant.imageId) : null,
    }));
    if (
      variants.some(
        (variant) =>
          !variant.sku.trim() ||
          !Number.isInteger(variant.stock_quantity) ||
          variant.stock_quantity < 0 ||
          !Number.isFinite(variant.additional_price) ||
          variant.additional_price < 0,
      )
    ) {
      setError("Each variant needs a SKU, valid stock, and a non-negative price adjustment.");
      return;
    }
    const activeOptions = variants.filter((variant) => variant.is_active);
    const optionKeys = activeOptions.map(
      (variant) =>
        `${variant.size.trim().toLowerCase()}|${variant.color.trim().toLowerCase()}`,
    );
    if (new Set(optionKeys).size !== optionKeys.length) {
      setError("Active variants must have unique size and color combinations.");
      return;
    }
    const splitOptions = (value) =>
      [...new Set(value.split(",").map((entry) => entry.trim()).filter(Boolean))];
    onSave({
      ...form,
      price,
      salePrice,
      stock,
      status: stock === 0 && form.status === "Published"
        ? "Out of Stock"
        : form.status,
      colors: variants.length
        ? [...new Set(activeOptions.map((variant) => variant.color.trim()).filter(Boolean))]
        : splitOptions(form.colorsText),
      sizes: variants.length
        ? [...new Set(activeOptions.map((variant) => variant.size.trim()).filter(Boolean))]
        : splitOptions(form.sizesText),
      variants,
      collectionIds: form.collectionIds.map(Number),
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
        onSubmit={handleSubmit}
        noValidate
        className="max-h-[calc(100dvh-32px)] w-full max-w-[760px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-[24px] font-bold text-[#302319]">
            {product ? "Edit Product" : "Add Product"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close product form"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-3 rounded-[10px] border border-[#dfb1a5] bg-[#fff0ec] px-3 py-2 text-[12px] font-bold text-[#9a3f35]">
            {error}
          </p>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            ["name", "Product Name", "text"],
            ["sku", "SKU", "text"],
            ["description", "Product Description", "text"],
          ].map(([name, label, type]) => (
            <label
              key={name}
              className={`text-[12px] font-extrabold text-[#302319] ${
                name === "description" ? "sm:col-span-2" : ""
              }`}
            >
              {label}
              <input
                name={name}
                type={type}
                value={form[name]}
                onChange={update}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
              />
            </label>
          ))}

          <label className="text-[12px] font-extrabold text-[#302319]">
            Category
            <select
              name="category"
              value={form.categoryId}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none"
            >
              <option value="">No category</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>{category.name}</option>
              ))}
            </select>
          </label>

          <label className="text-[12px] font-extrabold text-[#302319]">
            Product Status
            <select
              name="status"
              value={form.status}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3 text-[13px] font-semibold outline-none"
            >
              {["Published", "Draft", "Archived", "Out of Stock"].map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>

          <fieldset className="sm:col-span-2 rounded-[12px] border border-[#eadbc8] bg-white/70 p-3">
            <legend className="px-1 text-[12px] font-extrabold text-[#302319]">
              Product Collections
            </legend>
            {collections.length ? (
              <div className="flex flex-wrap gap-x-5 gap-y-2">
                {collections.map((collection) => (
                  <label
                    key={collection.id}
                    className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#604a36]"
                  >
                    <input
                      type="checkbox"
                      checked={form.collectionIds.includes(String(collection.id))}
                      onChange={() => toggleCollection(collection.id)}
                      className="h-4 w-4 accent-[#704316]"
                    />
                    {collection.name}
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-[11px] text-[#796754]">
                No active collections are available.
              </p>
            )}
          </fieldset>

          <label className="text-[12px] font-extrabold text-[#302319]">
            Price
            <input
              name="price"
              type="number"
              min="0"
              step="1"
              value={form.price}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
            />
          </label>

          <label className="text-[12px] font-extrabold text-[#302319]">
            Sale Price (optional)
            <input
              name="salePrice"
              type="number"
              min="0"
              step="0.01"
              value={form.salePrice ?? ""}
              onChange={update}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
            />
          </label>

          <label className="text-[12px] font-extrabold text-[#302319]">
            Stock Quantity
            <input
              name="stock"
              type="number"
              min="0"
              step="1"
              value={form.stock}
              onChange={update}
              disabled={!form.stock_is_tracked}
              className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
            />
          </label>

          <div className="flex flex-col justify-center gap-2">
            <label className="inline-flex items-center gap-2 text-[12px] font-bold text-[#604a36]">
              <input
                type="checkbox"
                checked={Boolean(form.stock_is_tracked)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    stock_is_tracked: event.target.checked,
                    stock: event.target.checked ? current.stock : 0,
                  }))
                }
                className="h-4 w-4 accent-[#704316]"
              />
              Track inventory quantity
            </label>
            <label className="inline-flex items-center gap-2 text-[12px] font-bold text-[#604a36]">
              <input
                type="checkbox"
                checked={Boolean(form.is_featured)}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    is_featured: event.target.checked,
                  }))
                }
                className="h-4 w-4 accent-[#704316]"
              />
              Feature on the homepage
            </label>
          </div>

          {form.is_featured && (
            <label className="text-[12px] font-extrabold text-[#302319]">
              Homepage position
              <input
                name="featured_position"
                type="number"
                min="0"
                step="1"
                value={form.featured_position ?? 100}
                onChange={update}
                className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
              />
            </label>
          )}

          {form.variants.length === 0 && (
            <>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Available Colors
                <input
                  name="colorsText"
                  value={form.colorsText}
                  onChange={update}
                  placeholder="Navy, Black"
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
                />
              </label>
              <label className="text-[12px] font-extrabold text-[#302319]">
                Available Sizes
                <input
                  name="sizesText"
                  value={form.sizesText}
                  onChange={update}
                  placeholder="S, M, L"
                  className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3 text-[13px] font-semibold outline-none"
                />
              </label>
            </>
          )}

          <section className="sm:col-span-2 rounded-[12px] border border-[#eadbc8] bg-white/70 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[12px] font-extrabold text-[#302319]">Product Variants</h3>
                <p className="mt-1 text-[10px] text-[#796754]">
                  Active variants control the actual color, size, price adjustment, stock, and image sold.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariant}
                className="min-h-9 rounded-full border border-[#cba775] px-3 text-[10px] font-extrabold text-[#704316]"
              >
                Add Variant
              </button>
            </div>
            {form.variants.length === 0 ? (
              <p className="mt-3 rounded-lg bg-[#f8f0e5] px-3 py-3 text-[11px] text-[#796754]">
                This product uses its general color and size options until variants are added.
              </p>
            ) : (
              <div className="mt-3 grid gap-3">
                {form.variants.map((variant, index) => (
                  <div key={variant.id || `new-${index}`} className={`grid gap-2 rounded-[10px] border p-3 sm:grid-cols-2 lg:grid-cols-3 ${variant.is_active ? "border-[#eadbc8]" : "border-dashed border-[#d6c9b8] opacity-70"}`}>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Size
                      <input value={variant.size || ""} onChange={(event) => updateVariant(index, { size: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]" />
                    </label>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Color
                      <input value={variant.color || ""} onChange={(event) => updateVariant(index, { color: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]" />
                    </label>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Variant SKU
                      <input value={variant.sku || ""} onChange={(event) => updateVariant(index, { sku: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]" />
                    </label>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Stock
                      <input type="number" min="0" step="1" value={variant.stock_quantity ?? 0} onChange={(event) => updateVariant(index, { stock_quantity: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]" />
                    </label>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Additional price
                      <input type="number" min="0" step="0.01" value={variant.additional_price ?? 0} onChange={(event) => updateVariant(index, { additional_price: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]" />
                    </label>
                    <label className="text-[10px] font-bold text-[#604a36]">
                      Variant image
                      <select value={variant.imageId || ""} onChange={(event) => updateVariant(index, { imageId: event.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#e5d5c1] bg-white px-2 text-[11px]">
                        <option value="">No variant image</option>
                        {(product?.images || []).map((image) => (
                          <option key={image.id} value={image.id}>{image.alt_text || `Catalog image ${image.id}`}</option>
                        ))}
                      </select>
                    </label>
                    <div className="flex items-center justify-between gap-2 sm:col-span-2 lg:col-span-3">
                      <label className="inline-flex items-center gap-2 text-[10px] font-bold text-[#604a36]">
                        <input type="checkbox" checked={Boolean(variant.is_active)} onChange={(event) => updateVariant(index, { is_active: event.target.checked })} className="accent-[#704316]" />
                        Available for sale
                      </label>
                      <button type="button" onClick={() => removeVariant(index)} className="text-[10px] font-bold text-[#a24737] underline">
                        {variant.id ? "Disable variant" : "Remove"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <label className="sm:col-span-2 text-[12px] font-extrabold text-[#302319]">
            Product Image
            <span className="mt-1 flex min-h-[88px] items-center gap-3 rounded-[12px] border border-dashed border-[#d8c3a6] bg-white px-3 py-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Product preview"
                  className="h-[64px] w-[64px] rounded-[9px] bg-[#f4eadc] object-contain"
                />
              ) : (
                <span className="grid h-[64px] w-[64px] place-items-center rounded-[9px] bg-[#fff1dc] text-[#704316]">
                  <ImagePlus size={24} aria-hidden="true" />
                </span>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImage}
                className="min-w-0 flex-1 text-[11px]"
              />
            </span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="mt-5 flex min-h-12 w-full items-center justify-center rounded-full bg-[#704316] text-[14px] font-extrabold text-white disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isSaving ? "Saving..." : product ? "Save Changes" : "Add Product"}
        </button>
      </form>
    </div>
  );
}

export default ProductFormModal;
