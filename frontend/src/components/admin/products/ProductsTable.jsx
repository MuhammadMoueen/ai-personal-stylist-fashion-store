import { Copy, CheckCircle2, CircleX, Edit3, ImagePlus, Trash2 } from "lucide-react";

function stockStyle(stock) {
  if (stock <= 0) return "bg-[#ffe2df] text-[#b24d42]";
  if (stock <= 30) return "bg-[#fff0c9] text-[#986619]";
  return "bg-[#ddf3df] text-[#2c7a43]";
}

function statusStyle(status) {
  if (status === "Published") return "bg-[#ddf3df] text-[#2c7a43]";
  if (status === "Out of Stock") return "bg-[#ffe2df] text-[#b24d42]";
  if (status === "Archived") return "bg-[#f0e9df] text-[#796754]";
  return "bg-[#eee9e1] text-[#64584b]";
}

function ProductsTable({
  products,
  selectedIds,
  onToggleOne,
  onToggleAll,
  onEdit,
  onDuplicate,
  onDelete,
}) {
  const allSelected =
    products.length > 0 && products.every((product) => selectedIds.has(product.id));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1040px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
            <th className="w-[48px] px-3 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onToggleAll(products)}
                aria-label="Select all displayed products"
                className="h-4 w-4 accent-[#704316]"
              />
            </th>
            <th className="px-2 py-3">Product</th>
            <th className="px-2 py-3">SKU</th>
            <th className="px-2 py-3">Category</th>
            <th className="px-2 py-3">Price</th>
            <th className="px-2 py-3">Stock</th>
            <th className="px-2 py-3">Status</th>
            <th className="px-2 py-3">Created</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => {
            const selected = selectedIds.has(product.id);
            return (
              <tr
                key={product.id}
                className={`border-b border-[#f1e8da] last:border-b-0 ${
                  selected ? "bg-[#fff5e5]" : "hover:bg-[#fffaf4]"
                }`}
              >
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleOne(product.id)}
                    aria-label={`Select ${product.name}`}
                    className="h-4 w-4 accent-[#704316]"
                  />
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-3">
                    {product.image ? (
                      <img
                        src={product.image}
                        alt={product.name}
                        className="h-[54px] w-[54px] rounded-[9px] bg-[#f4eadc] object-contain"
                      />
                    ) : (
                      <span className="grid h-[54px] w-[54px] place-items-center rounded-[9px] bg-[#f4eadc] text-[#a66b24]" aria-label="No product image">
                        <ImagePlus size={20} aria-hidden="true" />
                      </span>
                    )}
                    <div>
                      <p className="text-[12px] font-extrabold text-[#302319]">{product.name}</p>
                      <p className="mt-1 text-[10px] text-[#604f40]">{product.description}</p>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-3">
                  <span className="inline-flex rounded-[7px] border border-[#eadbc7] bg-[#fffaf4] px-2 py-1 text-[10px] font-extrabold text-[#604f40]">
                    {product.sku}
                  </span>
                </td>
                <td className="px-2 py-3">
                  <span className="inline-flex rounded-full border border-[#eadbc7] bg-white px-2.5 py-1 text-[10px] font-extrabold text-[#604f40]">
                    {product.category}
                  </span>
                </td>
                <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">
                  Rs. {Number(product.effective_price ?? product.price).toLocaleString("en-PK")}
                </td>
                <td className="px-2 py-3">
                  <span className={`inline-flex min-w-10 justify-center rounded-full px-2.5 py-1 text-[11px] font-extrabold ${stockStyle(product.stock)}`}>
                    {product.stock}
                  </span>
                </td>
                <td className="px-2 py-3">
                  <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${statusStyle(product.status)}`}>
                    {product.status === "Published" ? (
                      <CheckCircle2 size={14} aria-hidden="true" />
                    ) : product.status === "Out of Stock" ? (
                      <CircleX size={14} aria-hidden="true" />
                    ) : null}
                    {product.status}
                  </span>
                </td>
                <td className="px-2 py-3 whitespace-nowrap text-[11px] font-bold text-[#604f40]">
                  {product.created}
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onEdit(product)}
                      aria-label={`Edit ${product.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                    >
                      <Edit3 size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicate(product)}
                      aria-label={`Duplicate ${product.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                    >
                      <Copy size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(product)}
                      aria-label={`Delete ${product.name}`}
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
  );
}

export default ProductsTable;
