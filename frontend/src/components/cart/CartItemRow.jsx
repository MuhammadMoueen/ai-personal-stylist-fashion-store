import { Minus, Plus, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { getProductImage, getProductSlug } from "../../data/shopProducts.js";

function QuantityControls({ quantity, onDecrease, onIncrease }) {
  return (
    <div className="inline-flex h-10 items-center overflow-hidden rounded-[10px] border border-[#e4d6c7] bg-white">
      <button
        type="button"
        onClick={onDecrease}
        disabled={quantity <= 1}
        aria-label="Decrease quantity"
        className="grid h-full w-9 place-items-center text-[#302319] hover:bg-[#f6eadb] disabled:cursor-not-allowed disabled:text-[#b9ab9b]"
      >
        <Minus size={15} aria-hidden="true" />
      </button>
      <span className="grid h-full min-w-10 place-items-center border-x border-[#e4d6c7] px-2 text-sm font-bold">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        aria-label="Increase quantity"
        className="grid h-full w-9 place-items-center text-[#302319] hover:bg-[#f6eadb]"
      >
        <Plus size={15} aria-hidden="true" />
      </button>
    </div>
  );
}

function CartItemRow({ item, onIncrease, onDecrease, onRemove }) {
  const { product, color, size, quantity, price } = item;
  const isDemo = product.tags?.includes("cart-demo");
  const productHref = isDemo
    ? "/products"
    : product.type === "recommendation-outfit"
      ? "/ai-stylist"
      : `/product/${getProductSlug(product)}`;

  return (
    <article className="grid grid-cols-[82px_minmax(0,1fr)] gap-3 border-b border-[#eee5da] px-3 py-4 last:border-b-0 sm:grid-cols-[106px_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:px-5">
      <Link
        to={productHref}
        aria-label={`View ${product.name}`}
        className="aspect-[0.84] overflow-hidden rounded-[12px] bg-[#f5e8d7]"
      >
        <img
          src={getProductImage(product)}
          alt={product.name}
          className="h-full w-full object-contain"
        />
      </Link>

      <div className="min-w-0">
        <Link
          to={productHref}
          className="block text-[14px] font-extrabold text-[#302319] hover:text-[#704316]"
        >
          {product.name}
        </Link>
        <p className="mt-1 text-[11px] leading-relaxed text-[#604a36] sm:text-xs">
          {color ? `Color: ${color}` : "One color"}
          {size && (
            <>
              <span className="mx-2 text-[#cbbba8]">|</span>
              Size: {size}
            </>
          )}
        </p>
        <p className="mt-2 text-[13px] font-extrabold text-[#302319] sm:hidden">
          Rs. {price.toLocaleString("en-PK")}
        </p>

        <div className="mt-3 flex items-center gap-2 sm:hidden">
          <QuantityControls
            quantity={quantity}
            onDecrease={onDecrease}
            onIncrease={onIncrease}
          />
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${product.name}`}
            className="grid h-10 w-10 place-items-center rounded-lg text-[#7d5230] hover:bg-[#f6eadb]"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="hidden items-center gap-5 sm:flex">
        <p className="w-[82px] text-[13px] font-extrabold text-[#302319]">
          Rs. {price.toLocaleString("en-PK")}
        </p>
        <QuantityControls
          quantity={quantity}
          onDecrease={onDecrease}
          onIncrease={onIncrease}
        />
        <div className="min-w-[94px] text-right">
          <p className="text-[13px] font-extrabold text-[#302319]">
            Rs. {(price * quantity).toLocaleString("en-PK")}
          </p>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${product.name}`}
            className="mt-2 grid h-8 w-8 place-items-center rounded-lg text-[#806044] hover:bg-[#f6eadb]"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export default CartItemRow;
