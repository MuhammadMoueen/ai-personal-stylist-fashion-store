import { useState } from "react";
import { ArrowLeft, ShoppingBag } from "lucide-react";
import { Link } from "react-router-dom";
import CartItemRow from "../../components/cart/CartItemRow.jsx";
import OrderSummary from "../../components/cart/OrderSummary.jsx";
import { useShopState } from "../../context/useShopState.js";

function CartPage() {
  const {
    cartItems,
    catalogCartError,
    catalogCartLoading,
    isCatalogCart,
    localCartError,
    localCartLoading,
    removeCatalogCartItem,
    removeFromCart,
    updateCatalogCartItemQuantity,
    updateCartQuantity,
  } = useShopState();
  const [actionError, setActionError] = useState("");
  const itemCount = cartItems.reduce(
    (total, item) => total + item.quantity,
    0,
  );
  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const shipping = 0;

  const changeQuantity = async (item, quantity) => {
    setActionError("");
    try {
      if (item.catalogItemId) {
        await updateCatalogCartItemQuantity(item.catalogItemId, quantity);
      } else {
        updateCartQuantity(
          item.product.id,
          item.color,
          item.size,
          quantity,
        );
      }
    } catch (error) {
      setActionError(error.message);
    }
  };

  const removeItem = async (item) => {
    setActionError("");
    try {
      if (item.catalogItemId) {
        await removeCatalogCartItem(item.catalogItemId);
      } else {
        removeFromCart(item.product.id, item.color, item.size);
      }
    } catch (error) {
      setActionError(error.message);
    }
  };

  return (
    <main className="relative w-full flex-1 overflow-hidden bg-[#fff7ed] text-[#21170f]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_28%,rgba(201,149,69,.12),transparent_25%),radial-gradient(circle_at_8%_82%,rgba(112,67,22,.08),transparent_22%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 sm:py-9 lg:px-8">
        <header className="flex items-center gap-4">
          <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border border-[#e8d4bc] bg-[#fff2e2] text-[#704316] shadow-[0_4px_12px_rgba(83,48,16,.06)] sm:h-[68px] sm:w-[68px]">
            <ShoppingBag size={32} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-[29px] font-bold leading-tight text-[#2d1c11] sm:text-[36px]">
              Your Shopping Cart
            </h1>
            <p className="mt-1 text-[12px] text-[#4f4032] sm:text-[14px]">
              Review your items and proceed to checkout.
            </p>
          </div>
        </header>

        {actionError && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-[#d8a39a] bg-[#fff3f0] px-4 py-3 text-sm text-[#8e352b]"
          >
            {actionError}
          </p>
        )}
        {!isCatalogCart && localCartError && (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-[#d8a39a] bg-[#fff3f0] px-4 py-3 text-sm text-[#8e352b]"
          >
            Some previously saved items could not be restored: {localCartError}
          </p>
        )}
        {isCatalogCart && catalogCartLoading ? (
          <p role="status" className="mt-7 text-center text-sm text-[#604a36]">
            Loading your saved cart...
          </p>
        ) : isCatalogCart && catalogCartError ? (
          <p
            role="alert"
            className="mt-5 rounded-xl border border-[#d8a39a] bg-[#fff3f0] px-4 py-3 text-sm text-[#8e352b]"
          >
            Could not load your saved cart: {catalogCartError}
          </p>
        ) : !isCatalogCart && localCartLoading && cartItems.length === 0 ? (
          <p role="status" className="mt-7 text-center text-sm text-[#604a36]">
            Restoring your saved cart...
          </p>
        ) : cartItems.length === 0 ? (
          <section className="mt-7 rounded-[22px] border border-[#ead9ca] bg-[#fffaf6] px-5 py-12 text-center shadow-[0_8px_24px_rgba(83,48,16,.05)]">
            <ShoppingBag
              size={42}
              className="mx-auto text-[#a66b24]"
              aria-hidden="true"
            />
            <h2 className="mt-4 font-display text-2xl font-bold text-[#302319]">
              Your cart is empty
            </h2>
            <p className="mt-2 text-sm text-[#604a36]">
              Explore the collection and add items to your cart.
            </p>
            <Link
              to="/products"
              className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#704316] px-6 text-sm font-bold text-white hover:bg-[#89572a] hover:text-white"
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Continue Shopping
            </Link>
          </section>
        ) : (
          <>
            <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_340px] xl:grid-cols-[minmax(0,1.7fr)_360px]">
              <section
                aria-label="Items in your cart"
                className="overflow-hidden rounded-[20px] border border-[#ead9ca] bg-[#fffaf6] shadow-[0_8px_24px_rgba(83,48,16,.05)]"
              >
                <div className="hidden grid-cols-[minmax(0,1.15fr)_82px_112px_94px] items-center px-5 py-4 text-[13px] font-extrabold text-[#302319] sm:grid">
                  <span>Product</span>
                  <span>Price</span>
                  <span>Quantity</span>
                  <span className="text-right">Total</span>
                </div>

                {cartItems.map((item) => {
                  const variantKey = `${item.product.id}-${item.color ?? "one-color"}-${item.size ?? "one-size"}`;
                  return (
                    <CartItemRow
                      key={variantKey}
                      item={item}
                      onDecrease={() => changeQuantity(item, item.quantity - 1)}
                      onIncrease={() => changeQuantity(item, item.quantity + 1)}
                      onRemove={() => removeItem(item)}
                    />
                  );
                })}
              </section>

              <OrderSummary
                itemCount={itemCount}
                subtotal={subtotal}
                shipping={shipping}
              />
            </div>

            <Link
              to="/products"
              className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#704316] bg-transparent px-5 text-[13px] font-bold text-[#302319] transition hover:bg-[#f6eadb] hover:text-[#302319]"
            >
              <ArrowLeft size={18} aria-hidden="true" />
              Continue Shopping
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default CartPage;
