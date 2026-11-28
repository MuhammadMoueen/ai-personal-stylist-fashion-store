import { ArrowLeft, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Link } from "react-router-dom";
import { useShopState } from "../../context/useShopState.js";
import { getProductImage, getProductSlug } from "../../data/shopProducts.js";

function CartPage() {
  const { cartItems, removeFromCart, updateCartQuantity } = useShopState();
  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );

  return (
    <main className="w-full flex-1 bg-[#fffaf6] text-[#21170f]">
      <div className="mx-auto w-full max-w-[1180px] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[1.4px] text-[#815323]">
              Your selections
            </p>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#2d1c11]">
              Shopping Cart
            </h1>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#704316] transition hover:text-[#a66b24]"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Continue shopping
          </Link>
        </div>

        {cartItems.length === 0 ? (
          <section className="mt-6 rounded-2xl border border-[#ead9ca] bg-[#fffaf6] px-5 py-12 text-center shadow-sm">
            <ShoppingBag
              size={38}
              className="mx-auto text-[#a66b24]"
              aria-hidden="true"
            />
            <h2 className="mt-3 font-display text-xl font-bold text-[#302319]">
              Your cart is empty
            </h2>
            <p className="mt-1 text-sm text-[#604a36]">
              Explore the collection and choose the options that suit you.
            </p>
            <Link
              to="/products"
              className="mt-5 inline-flex min-h-10 items-center justify-center rounded-full bg-[#704316] px-5 text-sm font-semibold text-white transition hover:bg-[#8a5827]"
            >
              Browse products
            </Link>
          </section>
        ) : (
          <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(260px,0.75fr)]">
            <section
              aria-label="Items in your cart"
              className="grid gap-3"
            >
              {cartItems.map((item) => {
                const { product, color, size, quantity, price } = item;
                const variantKey = `${product.id}-${color ?? "one-color"}-${size ?? "one-size"}`;
                const isRecommendationOutfit =
                  product.type === "recommendation-outfit";
                const productHref = isRecommendationOutfit
                  ? "/ai-stylist"
                  : `/product/${getProductSlug(product)}`;

                return (
                  <article
                    key={variantKey}
                    className="grid grid-cols-[88px_minmax(0,1fr)] gap-3 rounded-2xl border border-[#ead9ca] bg-[#fffaf6] p-3 shadow-[0_3px_10px_rgba(83,48,16,0.05)] sm:grid-cols-[112px_minmax(0,1fr)_auto] sm:items-center sm:gap-4 sm:p-4"
                  >
                    <Link
                      to={productHref}
                      aria-label={`View ${product.name}`}
                      className="aspect-square overflow-hidden rounded-xl bg-[#f5e4d3]"
                    >
                      <img
                        src={getProductImage(product)}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    </Link>

                    <div className="min-w-0">
                      <Link
                        to={productHref}
                        className="truncate font-semibold text-[#302319] hover:text-[#a66b24]"
                      >
                        {product.name}
                      </Link>
                      <p className="mt-1 text-xs text-[#604a36]">
                        {isRecommendationOutfit
                          ? "AI outfit bundle"
                          : color
                            ? `Color: ${color}`
                            : "One color"}
                        {size ? ` · Size: ${size}` : ""}
                      </p>
                      <p className="mt-1 text-sm font-bold text-[#805315]">
                        PKR {price.toLocaleString("en-PK")}
                      </p>
                      <div className="mt-3 flex items-center gap-2 sm:hidden">
                        <QuantityControls
                          quantity={quantity}
                          onDecrease={() =>
                            updateCartQuantity(
                              product.id,
                              color,
                              size,
                              quantity - 1,
                            )
                          }
                          onIncrease={() =>
                            updateCartQuantity(
                              product.id,
                              color,
                              size,
                              quantity + 1,
                            )
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(product.id, color, size)
                          }
                          aria-label={`Remove ${product.name} from cart`}
                          className="grid h-9 w-9 place-items-center rounded-lg text-[#805315] transition hover:bg-[#f8eddf]"
                        >
                          <Trash2 size={17} aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="hidden items-center gap-3 sm:flex">
                      <QuantityControls
                        quantity={quantity}
                        onDecrease={() =>
                          updateCartQuantity(
                            product.id,
                            color,
                            size,
                            quantity - 1,
                          )
                        }
                        onIncrease={() =>
                          updateCartQuantity(
                            product.id,
                            color,
                            size,
                            quantity + 1,
                          )
                        }
                      />
                      <div className="min-w-[98px] text-right">
                        <p className="text-sm font-bold text-[#302319]">
                          PKR {(price * quantity).toLocaleString("en-PK")}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            removeFromCart(product.id, color, size)
                          }
                          aria-label={`Remove ${product.name} from cart`}
                          className="mt-1 text-[11px] font-semibold text-[#8a5a36] underline underline-offset-2 hover:text-[#a66b24]"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>

            <aside className="rounded-2xl border border-[#ead9ca] bg-[#fbf0e2] p-5">
              <h2 className="font-display text-xl font-bold text-[#302319]">
                Order Summary
              </h2>
              <div className="mt-4 flex justify-between gap-3 text-sm text-[#493727]">
                <span>Items ({cartItems.reduce((sum, item) => sum + item.quantity, 0)})</span>
                <span>PKR {subtotal.toLocaleString("en-PK")}</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#604a36]">
                Delivery and payment are not connected in this frontend preview.
              </p>
              <div className="my-4 border-t border-[#e7d4be]" />
              <div className="flex justify-between gap-3 font-bold text-[#302319]">
                <span>Subtotal</span>
                <span>PKR {subtotal.toLocaleString("en-PK")}</span>
              </div>
              <button
                type="button"
                disabled
                className="mt-5 min-h-11 w-full cursor-not-allowed rounded-full bg-[#a99c8c] px-4 text-sm font-bold text-white"
              >
                Checkout unavailable
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}

function QuantityControls({ quantity, onDecrease, onIncrease }) {
  return (
    <div
      className="inline-flex h-9 items-center overflow-hidden rounded-lg border border-[#ead9ca] bg-[#fffaf6]"
      aria-label="Cart item quantity"
    >
      <button
        type="button"
        onClick={onDecrease}
        disabled={quantity <= 1}
        aria-label="Decrease cart item quantity"
        className="grid h-full w-9 place-items-center text-[#302319] transition hover:bg-[#f8eddf] disabled:cursor-not-allowed disabled:text-[#b7a99a]"
      >
        <Minus size={14} aria-hidden="true" />
      </button>
      <span className="grid h-full min-w-10 place-items-center border-x border-[#ead9ca] px-2 text-xs">
        {quantity}
      </span>
      <button
        type="button"
        onClick={onIncrease}
        aria-label="Increase cart item quantity"
        className="grid h-full w-9 place-items-center text-[#302319] transition hover:bg-[#f8eddf]"
      >
        <Plus size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

export default CartPage;
