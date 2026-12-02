import { useEffect, useRef, useState } from "react";
import { Package, X } from "lucide-react";
import AccountSidebar from "../../components/orders/AccountSidebar.jsx";
import OrderCard from "../../components/orders/OrderCard.jsx";
import { useAuth } from "../../context/useAuth.js";
import { ordersDemoData } from "../../data/ordersDemoData.js";
import { apiRequest } from "../../lib/apiClient.js";

const filters = [
  "All Orders",
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
];

function mapServerOrder(order) {
  return {
    id: order.id,
    orderNumber: order.order_number,
    orderDate: new Date(order.created_at).toLocaleDateString("en-PK", {
      year: "numeric",
      month: "short",
      day: "numeric",
    }),
    status: order.status,
    items: order.items.map((item) => ({
      lineId: item.id,
      productId: item.product,
      productName: item.product_name,
      color: item.color || "One color",
      size: item.size || "One size",
      quantity: item.quantity,
      price: Number(item.unit_price),
      image: "",
    })),
    itemCount: order.items.reduce((count, item) => count + item.quantity, 0),
    total: Number(order.total),
    paymentMethod: order.payment_method,
    paymentStatus: order.payment_status,
    paymentReference: order.payment_reference,
    estimatedDelivery: order.shipping_method_name || "To be confirmed",
    deliveredDate: null,
    trackingNumber: order.tracking_number,
    courierName: order.courier_name,
    trackingUrl: order.tracking_url,
    shipmentStatus: order.shipment_status,
    isServerOrder: true,
  };
}

function OrdersPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [activeFilter, setActiveFilter] = useState("All Orders");
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);
  const [serverOrderState, setServerOrderState] = useState({
    userId: null,
    orders: [],
    error: "",
  });
  const dialogRef = useRef(null);

  useEffect(() => {
    if (!user) return undefined;
    const controller = new AbortController();
    apiRequest("/orders/", { signal: controller.signal })
      .then((response) => {
        if (controller.signal.aborted) return;
        setServerOrderState({
          userId: user.id,
          orders: response.map(mapServerOrder),
          error: "",
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setServerOrderState({
            userId: user.id,
            orders: [],
            error: error.message,
          });
        }
      });
    return () => controller.abort();
  }, [user]);

  const serverOrders =
    serverOrderState.userId === user?.id ? serverOrderState.orders : [];
  const isLoadingOrders = Boolean(
    user && serverOrderState.userId !== user.id,
  );
  const ordersError =
    user && serverOrderState.userId === user.id ? serverOrderState.error : "";
  const orders = user
    ? serverOrders
    : authLoading
      ? []
      : ordersDemoData;
  const counts = {
    "All Orders": orders.length,
    Pending: orders.filter((order) => order.status === "Pending").length,
    Processing: orders.filter((order) => order.status === "Processing").length,
    Shipped: orders.filter((order) => order.status === "Shipped").length,
    Delivered: orders.filter((order) => order.status === "Delivered").length,
    Cancelled: orders.filter((order) => order.status === "Cancelled").length,
  };

  const visibleOrders =
    activeFilter === "All Orders"
      ? orders
      : orders.filter((order) => order.status === activeFilter);
  const modalOrder = trackingOrder ?? selectedOrder;

  useEffect(() => {
    if (!modalOrder) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSelectedOrder(null);
        setTrackingOrder(null);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [modalOrder]);

  const closeModal = () => {
    setSelectedOrder(null);
    setTrackingOrder(null);
  };

  return (
    <main className="relative w-full flex-1 overflow-hidden bg-[#fff7ed] text-[#21170f]">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_92%_24%,rgba(201,149,69,.12),transparent_24%),radial-gradient(circle_at_8%_82%,rgba(112,67,22,.07),transparent_20%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid w-full max-w-[1280px] gap-5 px-4 py-7 sm:px-6 sm:py-9 lg:grid-cols-[230px_minmax(0,1fr)] lg:px-8">
        <AccountSidebar />

        <section className="min-w-0">
          <header className="flex items-center gap-3">
            <span className="grid h-[58px] w-[58px] shrink-0 place-items-center rounded-full border border-[#ead8c0] bg-[#fff3e2] text-[#704316] sm:h-[66px] sm:w-[66px]">
              <Package size={31} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-[30px] font-bold leading-tight text-[#302319] sm:text-[36px]">
                My Orders
              </h1>
              <p className="mt-1 text-[12px] text-[#604a36] sm:text-[14px]">
                Track, manage, and view details of your orders.
              </p>
            </div>
          </header>

          <div
            role="tablist"
            aria-label="Filter orders by status"
            className="mt-5 grid grid-cols-2 gap-1 rounded-[16px] border border-[#eadbc8] bg-[#fffaf6] p-1.5 shadow-[0_4px_12px_rgba(83,48,16,.03)] sm:flex sm:flex-wrap"
          >
            {filters.map((filter) => {
              const isActive = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveFilter(filter)}
                  className={`min-h-[44px] flex-1 rounded-full px-3 text-[12px] font-extrabold transition-colors sm:min-w-[120px] ${
                    isActive
                      ? "bg-[#704316] text-white"
                      : "text-[#302319] hover:bg-[#f6eadb]"
                  }`}
                >
                  {filter} ({counts[filter]})
                </button>
              );
            })}
          </div>

          {(authLoading || isLoadingOrders) && (
            <p role="status" className="mt-4 text-sm text-[#604a36]">
              Loading your orders...
            </p>
          )}
          {ordersError && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-[#d8a39a] bg-[#fff3f0] px-4 py-3 text-sm text-[#8e352b]"
            >
              Could not load your orders: {ordersError}
            </p>
          )}

          <div className="mt-4 grid gap-3">
            {!authLoading &&
            !isLoadingOrders &&
            !ordersError &&
            visibleOrders.length > 0 ? (
              visibleOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  onViewDetails={setSelectedOrder}
                  onTrackOrder={setTrackingOrder}
                />
              ))
            ) : !authLoading && !isLoadingOrders && !ordersError ? (
              <section className="rounded-[16px] border border-[#eadbc8] bg-[#fffaf6] px-5 py-12 text-center">
                <h2 className="font-display text-xl font-bold text-[#302319]">
                  No {activeFilter.toLowerCase()} found
                </h2>
                <p className="mt-2 text-sm text-[#604a36]">
                  {user
                    ? "There are no orders with this status."
                    : "There are no demo orders with this status."}
                </p>
              </section>
            ) : null}
          </div>
        </section>
      </div>

      {modalOrder && (
        <div
          className="fixed inset-0 z-[1200] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-modal-heading"
            className="max-h-[calc(100dvh-32px)] w-full max-w-[560px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.8px] text-[#704316]">
                  {trackingOrder
                    ? trackingOrder.isServerOrder
                      ? "Shipment Tracking"
                      : "Demo Tracking"
                    : "Order Details"}
                </p>
                <h2 id="order-modal-heading" className="mt-1 font-display text-[24px] font-bold text-[#302319]">
                  Order #{modalOrder.orderNumber}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#eadbc8] text-[#604a36] hover:bg-[#f6eadb]"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {modalOrder.isServerOrder && (
              <div className="mt-4 rounded-[12px] border border-[#eee3d5] bg-white p-3 text-[12px] text-[#604a36]">
                <p>
                  Payment: <strong className="text-[#302319]">
                    {modalOrder.paymentMethod === "Safepay"
                      ? "Safepay (historical)"
                      : modalOrder.paymentMethod || "Not recorded"}
                  </strong>
                  {modalOrder.paymentStatus && (
                    <> · Status: <strong className="text-[#302319]">{modalOrder.paymentStatus}</strong></>
                  )}
                </p>
                {modalOrder.paymentReference && (
                  <p className="mt-1 break-all text-[10px]">
                    Reference: {modalOrder.paymentReference}
                  </p>
                )}
              </div>
            )}

            {trackingOrder ? (
              <div className="mt-5 rounded-[14px] border border-[#d8d8f1] bg-[#f4f4ff] p-4">
                {trackingOrder.isServerOrder ? (
                  <>
                    <p className="text-[12px] font-bold text-[#4f4eaa]">
                      {trackingOrder.shipmentStatus || "Tracking pending"}
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#604a36]">
                      {trackingOrder.courierName
                        ? `Courier: ${trackingOrder.courierName}. `
                        : ""}
                      {trackingOrder.trackingNumber
                        ? `Tracking number: ${trackingOrder.trackingNumber}.`
                        : "Tracking details will appear when the shipment is dispatched."}
                    </p>
                    {trackingOrder.trackingUrl && (
                      <a
                        href={trackingOrder.trackingUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex text-sm font-bold text-[#4f4eaa] underline"
                      >
                        Open courier tracking
                      </a>
                    )}
                  </>
                ) : (
                  <>
                    <p className="text-[12px] font-bold text-[#4f4eaa]">
                      Shipped — local demo tracking
                    </p>
                    <p className="mt-2 text-[13px] leading-relaxed text-[#604a36]">
                      Estimated delivery: {trackingOrder.estimatedDelivery}.
                      No real courier or backend tracking is connected.
                    </p>
                  </>
                )}
              </div>
            ) : null}

            <div className="mt-5 grid gap-3">
              {modalOrder.items.map((item) => (
                <div
                  key={`${modalOrder.id}-${item.lineId ?? item.productId}`}
                  className="flex items-center gap-3 rounded-[12px] border border-[#eee3d5] p-3"
                >
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.productName}
                      className="h-[64px] w-[64px] rounded-[9px] bg-[#f7ead9] object-contain"
                    />
                  ) : (
                    <span
                      aria-label={item.productName}
                      className="grid h-[64px] w-[64px] shrink-0 place-items-center rounded-[9px] bg-[#f7ead9] font-display text-xl font-bold text-[#704316]"
                    >
                      {item.productName.slice(0, 1)}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-extrabold text-[#302319]">
                      {item.productName}
                    </p>
                    <p className="mt-1 text-[11px] text-[#604a36]">
                      {item.color} · Size {item.size} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-[12px] font-extrabold text-[#302319]">
                    Rs. {(item.price * item.quantity).toLocaleString("en-PK")}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex justify-between border-t border-[#eee3d5] pt-4">
              <span className="font-extrabold text-[#302319]">Total</span>
              <span className="font-extrabold text-[#302319]">
                Rs. {modalOrder.total.toLocaleString("en-PK")}
              </span>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default OrdersPage;
