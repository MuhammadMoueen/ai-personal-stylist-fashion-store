import { CheckCircle2, Clock3, Truck, X, XCircle } from "lucide-react";

const statusIcons = {
  Pending: Clock3,
  Processing: Clock3,
  Shipped: Truck,
  Delivered: CheckCircle2,
  Cancelled: XCircle,
};

function OrderDetailsModal({ order, onClose }) {
  if (!order) return null;
  const StatusIcon = statusIcons[order.status] ?? Clock3;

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
        aria-labelledby="order-details-heading"
        className="max-h-[calc(100dvh-32px)] w-full max-w-[620px] overflow-auto rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[.7px] text-[#704316]">Order Details</p>
            <h2 id="order-details-heading" className="mt-1 font-display text-[24px] font-bold text-[#302319]">
              #{order.id}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 rounded-[14px] border border-[#eee3d5] p-4 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-bold text-[#604f40]">Customer</p>
            <p className="mt-1 text-[13px] font-extrabold text-[#302319]">{order.customerName}</p>
            <p className="mt-1 text-[11px] text-[#604f40]">{order.email}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#604f40]">Date & Time</p>
            <p className="mt-1 text-[13px] font-extrabold text-[#302319]">{order.date}</p>
            <p className="mt-1 text-[11px] text-[#604f40]">{order.time}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#604f40]">Payment Method</p>
            <p className="mt-1 text-[13px] font-extrabold text-[#302319]">
              {order.payment === "Safepay"
                ? "Safepay (historical)"
                : order.payment}
            </p>
            <p className="mt-1 text-[11px] text-[#604f40]">
              Payment status: {order.paymentStatus || "Not recorded"}
            </p>
            {order.paymentReference && (
              <p className="mt-1 break-all text-[10px] text-[#604f40]">
                Reference: {order.paymentReference}
              </p>
            )}
          </div>
          <div>
            <p className="text-[11px] font-bold text-[#604f40]">Status</p>
            <p className="mt-1 flex items-center gap-1.5 text-[13px] font-extrabold text-[#302319]">
              <StatusIcon size={16} aria-hidden="true" />
              {order.status}
            </p>
          </div>
        </div>

        <div className="mt-4 grid gap-3">
          {order.items.map((item, index) => (
            <div key={`${item.name}-${index}`} className="flex items-center gap-3 rounded-[12px] border border-[#eee3d5] p-3">
              {item.image ? (
                <img src={item.image} alt={item.name} className="h-[64px] w-[64px] rounded-[8px] bg-[#f4eadc] object-contain" />
              ) : (
                <span className="grid h-[64px] w-[64px] shrink-0 place-items-center rounded-[8px] bg-[#f4eadc] font-display text-xl font-bold text-[#704316]">
                  {item.name.slice(0, 1)}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-extrabold text-[#302319]">{item.name}</p>
                <p className="mt-1 text-[11px] text-[#604f40]">
                  {item.color || "No color"} · {item.size ? `Size ${item.size}` : "No size"} · Quantity: {item.quantity}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-[12px] border border-[#eee3d5] p-4">
          <p className="text-[11px] font-bold text-[#604f40]">Shipping address</p>
          <p className="mt-1 text-[12px] leading-relaxed text-[#302319]">
            {[order.shippingAddress, order.city, order.province, order.postalCode]
              .filter(Boolean)
              .join(", ") || "Address unavailable"}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#eee3d5] pt-4">
          <span className="text-[13px] font-extrabold text-[#302319]">Total Amount</span>
          <span className="font-display text-[20px] font-bold text-[#302319]">
            Rs. {order.amount.toLocaleString("en-PK")}
          </span>
        </div>
      </section>
    </div>
  );
}

export default OrderDetailsModal;
