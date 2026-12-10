import { useEffect, useState } from "react";
import {
  ArrowRight,
  Banknote,
  CalendarCheck,
  Check,
  CreditCard,
  Mail,
  MapPin,
  PackageCheck,
  Phone,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  Truck,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/useAuth.js";
import { useShopState } from "../../context/useShopState.js";
import { getProductImage } from "../../data/shopProducts.js";
import { apiRequest } from "../../lib/apiClient.js";
import { formatFixedNumber } from "../../lib/numberFormat.js";

const initialForm = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  province: "",
  postalCode: "",
};

function CheckoutField({ icon: Icon, label, name, value, onChange, type = "text", error, children }) {
  return (
    <label className="min-w-0 text-[12px] font-extrabold text-[#302319]">
      {label}
      <span className={`mt-1 flex h-12 items-center rounded-[12px] border bg-white px-3 ${error ? "border-[#b95f4d]" : "border-[#d9c6ad]"} focus-within:border-[#a66b24]`}>
        <Icon size={18} className="mr-2 shrink-0 text-[#704316]" aria-hidden="true" />
        {children ?? (
          <input
            type={type}
            name={name}
            value={value}
            onChange={onChange}
            className="min-w-0 flex-1 bg-transparent text-[13px] font-semibold text-[#302319] outline-none"
            aria-invalid={Boolean(error)}
          />
        )}
      </span>
      {error && <span className="mt-1 block text-[11px] text-[#9a3f35]">{error}</span>}
    </label>
  );
}

function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    cartItems,
    catalogCartError,
    catalogCartLoading,
    clearCatalogCartState,
    isCatalogCart,
  } = useShopState();
  const [form, setForm] = useState(initialForm);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState("COD");
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [shippingMethods, setShippingMethods] = useState([]);
  const [shippingMethodId, setShippingMethodId] = useState("");
  const [shippingQuoteState, setShippingQuoteState] = useState(null);
  const [shippingMethodsError, setShippingMethodsError] = useState("");
  const paymentMethod = "Cash on Delivery";
  const checkoutForm = {
    ...form,
    fullName: form.fullName || user?.full_name || "",
    email: form.email || user?.email || "",
  };
  const itemCount = cartItems.reduce((total, item) => total + item.quantity, 0);
  const subtotal = cartItems.reduce(
    (total, item) => total + item.price * item.quantity,
    0,
  );
  const quoteKey = [
    formatFixedNumber(subtotal, 2),
    shippingMethodId,
    checkoutForm.city,
    checkoutForm.province,
  ].join("|");
  const quoteState =
    shippingQuoteState?.key === quoteKey ? shippingQuoteState : null;
  const shippingQuote = quoteState?.data ?? null;
  const shippingError =
    shippingMethodsError || quoteState?.error || "";
  const shipping = isCatalogCart
    ? Number(shippingQuote?.shipping_fee ?? 0)
    : 0;

  useEffect(() => {
    if (!isCatalogCart) return undefined;
    const controller = new AbortController();
    apiRequest("/shipping-methods/", { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        const methods = (response.results || response).filter(
          (method) => method.is_active,
        );
        setShippingMethods(methods);
        setShippingMethodId((current) =>
          methods.some((method) => String(method.id) === current)
            ? current
            : String(methods[0]?.id ?? ""),
        );
        setShippingMethodsError(
          methods.length ? "" : "No active shipping methods are available.",
        );
      })
      .catch((error) => {
        if (!controller.signal.aborted) setShippingMethodsError(error.message);
      });
    return () => controller.abort();
  }, [isCatalogCart]);

  useEffect(() => {
    if (
      !isCatalogCart ||
      !shippingMethodId ||
      !cartItems.length
    ) {
      return undefined;
    }

    const controller = new AbortController();
    apiRequest("/shipping/calculate/", {
      method: "POST",
      signal: controller.signal,
      body: {
        subtotal: formatFixedNumber(subtotal, 2),
        shipping_method_id: Number(shippingMethodId),
        city: checkoutForm.city,
        province: checkoutForm.province,
        country: "Pakistan",
      },
    })
      .then((quote) => {
        if (!controller.signal.aborted) {
          setShippingQuoteState({ key: quoteKey, data: quote, error: "" });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setShippingQuoteState({
            key: quoteKey,
            data: null,
            error: error.message,
          });
        }
      });
    return () => controller.abort();
  }, [
    cartItems.length,
    checkoutForm.city,
    checkoutForm.province,
    isCatalogCart,
    shippingMethodId,
    quoteKey,
    subtotal,
  ]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({ ...current, [name]: "" }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setCheckoutError("");
    const nextErrors = {};
    Object.entries(checkoutForm).forEach(([name, value]) => {
      if (!value.trim()) nextErrors[name] = "This field is required.";
    });
    if (
      checkoutForm.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkoutForm.email)
    ) {
      nextErrors.email = "Enter a valid email address.";
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (isCatalogCart && catalogCartError) {
      setCheckoutError(`Your cart could not be loaded: ${catalogCartError}`);
      return;
    }
    if (isCatalogCart && !shippingMethodId) {
      setCheckoutError("Choose an available shipping method before continuing.");
      return;
    }
    if (isCatalogCart && shippingError) {
      setCheckoutError(`Shipping could not be calculated: ${shippingError}`);
      return;
    }
    if (isCatalogCart && !shippingQuote) {
      setCheckoutError("Waiting for the server to calculate shipping.");
      return;
    }

    setIsSubmitting(true);
    if (isCatalogCart) {
      try {
        const order = await apiRequest("/orders/checkout/", {
          method: "POST",
          body: {
            full_name: checkoutForm.fullName,
            email: checkoutForm.email,
            phone: checkoutForm.phone,
            shipping_address: checkoutForm.address,
            city: checkoutForm.city,
            province: checkoutForm.province,
            postal_code: checkoutForm.postalCode,
            country: "Pakistan",
            payment_method: paymentMethod,
            shipping_method_id: Number(shippingMethodId),
          },
        });

        clearCatalogCartState();
        navigate("/order-confirmation", { state: { order } });
      } catch (error) {
        setCheckoutError(error.message);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    window.setTimeout(() => {
      setIsSubmitting(false);
      navigate("/order-confirmation");
    }, 500);
  };

  return (
    <main className="w-full flex-1 overflow-hidden bg-[linear-gradient(135deg,#fffaf3_0%,#f8ead9_100%)] text-[#21170f]">
      <div className="mx-auto w-full max-w-[1280px] px-4 py-7 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border border-[#eadbc8] bg-[#fff3e2] text-[#704316]">
              <CreditCard size={30} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-[34px] font-bold leading-tight text-[#302319]">
                Checkout
              </h1>
              <p className="mt-1 text-[13px] text-[#604a36]">
                Complete your order in just a few steps.
              </p>
            </div>
          </div>

          <div className="hidden min-w-[340px] items-center text-[12px] font-bold sm:flex">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#704316] text-white">
              <ShoppingCart size={19} aria-hidden="true" />
            </span>
            <span className="h-px flex-1 bg-[#704316]" />
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#704316] text-white">
              <Check size={20} aria-hidden="true" />
            </span>
            <span className="h-px flex-1 bg-[#d7c4ac]" />
            <span className="grid h-10 w-10 place-items-center rounded-full border border-[#d7c4ac] bg-[#fffaf6] text-[#9b8a78]">
              <PackageCheck size={19} aria-hidden="true" />
            </span>
          </div>
        </header>

        <form onSubmit={handleSubmit} noValidate className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.65fr)_360px]">
          <div className="grid gap-5">
            <section className="rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)]">
              <h2 className="flex items-center gap-3 font-display text-[22px] font-bold text-[#302319]">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#704316] text-[14px] text-white">1</span>
                Shipping Information
              </h2>
              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <CheckoutField icon={UserRound} label="Full Name *" name="fullName" value={checkoutForm.fullName} onChange={handleChange} error={errors.fullName} />
                <CheckoutField icon={Phone} label="Phone Number *" name="phone" value={checkoutForm.phone} onChange={handleChange} type="tel" error={errors.phone} />
                <div className="sm:col-span-2">
                  <CheckoutField icon={Mail} label="Email Address *" name="email" value={checkoutForm.email} onChange={handleChange} type="email" error={errors.email} />
                </div>
                <div className="sm:col-span-2">
                  <CheckoutField icon={MapPin} label="Shipping Address *" name="address" value={checkoutForm.address} onChange={handleChange} error={errors.address} />
                </div>
                <CheckoutField icon={MapPin} label="City *" name="city" value={checkoutForm.city} onChange={handleChange} error={errors.city} />
                <CheckoutField icon={MapPin} label="Province *" name="province" value={checkoutForm.province} onChange={handleChange} error={errors.province} />
                <CheckoutField icon={CalendarCheck} label="Postal Code *" name="postalCode" value={checkoutForm.postalCode} onChange={handleChange} error={errors.postalCode} />
              </div>
            </section>

            <section className="rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)]">
              <h2 className="flex items-center gap-3 font-display text-[22px] font-bold text-[#302319]">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#704316] text-[14px] text-white">2</span>
                Payment Method
              </h2>
              <div className="mt-5 grid gap-3">
                {[
                  {
                    id: "COD",
                    label: "Cash on Delivery",
                    icon: Banknote,
                    disabled: false,
                  },
                  {
                    id: "Safepay",
                    label: "Safepay Payment — Coming Soon",
                    icon: CreditCard,
                    disabled: true,
                  },
                ].map(({ id, label, icon: Icon, disabled }) => (
                  <label key={id} className={`flex min-h-[52px] items-center gap-3 rounded-[12px] border px-4 ${disabled ? "cursor-not-allowed bg-[#f7f1e9] opacity-70" : "cursor-pointer"} ${selectedPaymentMethod === id ? "border-[#704316] bg-[#fff8ee]" : "border-[#d9c6ad] bg-white"}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={id}
                      checked={selectedPaymentMethod === id}
                      disabled={disabled}
                      onChange={(event) =>
                        setSelectedPaymentMethod(event.target.value)
                      }
                      className="h-4 w-4 accent-[#704316]"
                    />
                    <Icon size={20} className="text-[#704316]" aria-hidden="true" />
                    <span className="text-[13px] font-extrabold text-[#302319]">{label}</span>
                  </label>
                ))}
              </div>
              <p className="mt-3 text-[11px] text-[#604a36]">
                Cash on Delivery is due when your order arrives. Online payment is not available yet.
              </p>
            </section>
          </div>

          <aside className="h-fit rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_8px_24px_rgba(83,48,16,.05)] lg:sticky lg:top-24">
            <h2 className="flex items-center gap-2 font-display text-[22px] font-bold text-[#302319]">
              <ShoppingCart size={24} className="text-[#704316]" aria-hidden="true" />
              Order Summary
            </h2>
            <div className="mt-4 grid gap-3">
              {cartItems.map((item) => (
                <div key={`${item.product.id}-${item.color}-${item.size}`} className="grid grid-cols-[58px_minmax(0,1fr)_auto] items-center gap-3">
                  <img src={getProductImage(item.product)} alt={item.product.name} className="h-[58px] w-[58px] rounded-[10px] bg-[#f7ead9] object-contain" />
                  <div className="min-w-0">
                    <p className="truncate text-[12px] font-extrabold text-[#302319]">{item.product.name}</p>
                    <p className="mt-1 text-[10px] text-[#604a36]">×{item.quantity}</p>
                    {(item.color || item.size) && (
                      <p className="mt-1 truncate text-[10px] text-[#786655]">
                        {[item.color, item.size].filter(Boolean).join(" · ")}
                      </p>
                    )}
                  </div>
                  <p className="text-[12px] font-extrabold text-[#302319]">Rs. {(item.price * item.quantity).toLocaleString("en-PK")}</p>
                </div>
              ))}
            </div>
            {isCatalogCart && (
              <label className="mt-5 block text-[12px] font-extrabold text-[#302319]">
                Shipping Method
                <select
                  value={shippingMethodId}
                  onChange={(event) => setShippingMethodId(event.target.value)}
                  disabled={!shippingMethods.length || isSubmitting}
                  className="mt-2 min-h-11 w-full rounded-[10px] border border-[#d9c6ad] bg-white px-3 text-[13px] font-semibold outline-none focus:border-[#a66b24]"
                >
                  {shippingMethods.map((method) => (
                    <option key={method.id} value={method.id}>
                      {method.name} — {method.estimated_delivery || "Delivery"}
                    </option>
                  ))}
                </select>
                {shippingError && (
                  <span
                    role="alert"
                    className="mt-2 block text-[11px] font-medium text-[#9a3f35]"
                  >
                    {shippingError}
                  </span>
                )}
              </label>
            )}
            <div className="mt-5 space-y-2 border-t border-[#eee3d5] pt-4 text-[13px]">
              <div className="flex justify-between"><span>Subtotal ({itemCount} items)</span><span>Rs. {subtotal.toLocaleString("en-PK")}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>Rs. {shipping.toLocaleString("en-PK")}</span></div>
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-[#eee3d5] pt-4">
              <span className="font-extrabold">Total</span>
              <span className="font-display text-[20px] font-bold">Rs. {(subtotal + shipping).toLocaleString("en-PK")}</span>
            </div>
            <button
              type="submit"
              disabled={
                isSubmitting ||
                !cartItems.length ||
                catalogCartLoading ||
                (isCatalogCart && (!shippingQuote || Boolean(shippingError)))
              }
              className="mt-5 flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#704316] px-5 text-[14px] font-extrabold text-white hover:bg-[#89572a] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting
                ? isCatalogCart
                  ? "Placing Order..."
                  : "Preparing Demo Order..."
                : isCatalogCart
                  ? "Place Order"
                  : "Place Demo Order"}
              {!isSubmitting && <ArrowRight size={19} aria-hidden="true" />}
            </button>
            {(checkoutError || catalogCartError) && (
              <p role="alert" className="mt-3 text-[12px] leading-relaxed text-[#9a3f35]">
                {checkoutError || catalogCartError}
              </p>
            )}
            <div className="mt-5 grid grid-cols-3 gap-2 text-center text-[10px] font-bold text-[#604a36]">
              <span className="grid place-items-center gap-1"><ShieldCheck size={21} />Secure Demo</span>
              <span className="grid place-items-center gap-1"><Truck size={21} />Fast Delivery</span>
              <span className="grid place-items-center gap-1"><RotateCcw size={21} />Easy Returns</span>
            </div>
          </aside>
        </form>
      </div>
    </main>
  );
}

export default CheckoutPage;
