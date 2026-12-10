import { useEffect, useRef } from "react";
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  Eye,
  MoreHorizontal,
  Banknote,
  Truck,
  XCircle,
  WalletCards,
} from "lucide-react";

const statusStyles = {
  Pending: { icon: Clock3, className: "bg-[#f5e9d8] text-[#704316]" },
  Approved: { icon: CheckCircle2, className: "bg-[#ddf3df] text-[#2c7a43]" },
  Rejected: { icon: XCircle, className: "bg-[#fde2df] text-[#9b4438]" },
  Processing: { icon: Clock3, className: "bg-[#fff0c9] text-[#8a6519]" },
  Shipped: { icon: Truck, className: "bg-[#e7e8ff] text-[#5556a8]" },
  Delivered: { icon: CheckCircle2, className: "bg-[#ddf3df] text-[#2c7a43]" },
  Cancelled: { icon: XCircle, className: "bg-[#fde2df] text-[#9b4438]" },
};

function PaymentBadge({ payment }) {
  const paymentLabel =
    payment === "Safepay" ? "Safepay (historical)" : payment;
  const Icon = ["COD", "Cash on Delivery"].includes(payment)
    ? Banknote
    : ["Safepay", "Card"].includes(payment)
      ? CreditCard
      : WalletCards;
  return (
    <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${
      ["Safepay", "Card"].includes(payment)
        ? "bg-[#edf1ff] text-[#555a9a]"
        : ["Easypaisa", "COD", "Cash on Delivery"].includes(payment)
          ? "bg-[#dcf5df] text-[#2c7a43]"
          : "bg-[#ffead1] text-[#a64d32]"
    }`}>
      <Icon size={14} strokeWidth={2} aria-hidden="true" />
      {paymentLabel}
    </span>
  );
}

function OrdersTable({
  orders,
  selectedIds,
  onToggleOne,
  onToggleAll,
  onView,
  onStatusChange,
  openMenuId,
  onOpenMenu,
}) {
  const menuRef = useRef(null);

  useEffect(() => {
    const close = (event) => {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        onOpenMenu(null);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [onOpenMenu]);

  const allSelected =
    orders.length > 0 && orders.every((order) => selectedIds.has(order.id));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
            <th className="w-[48px] px-3 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onToggleAll(orders)}
                aria-label="Select all displayed orders"
                className="h-4 w-4 accent-[#704316]"
              />
            </th>
            <th className="px-2 py-3">Order #</th>
            <th className="px-2 py-3">Customer</th>
            <th className="px-2 py-3">Date <span aria-hidden="true">⌄</span></th>
            <th className="px-2 py-3">Items</th>
            <th className="px-2 py-3">Amount</th>
            <th className="px-2 py-3">Payment <span aria-hidden="true">⌄</span></th>
            <th className="px-2 py-3">Status</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const status = statusStyles[order.status] ?? statusStyles.Pending;
            const StatusIcon = status.icon;
            const selected = selectedIds.has(order.id);
            return (
              <tr
                key={order.id}
                className={`border-b border-[#f1e8da] last:border-b-0 ${
                  selected ? "bg-[#fff5e5]" : "hover:bg-[#fffaf4]"
                }`}
              >
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleOne(order.id)}
                    aria-label={`Select order ${order.id}`}
                    className="h-4 w-4 accent-[#704316]"
                  />
                </td>
                <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">#{order.id}</td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-2">
                    {order.customerAvatar ? (
                      <img
                        src={order.customerAvatar}
                        alt=""
                        className="h-9 w-9 rounded-full bg-[#f2e7da] object-cover"
                      />
                    ) : (
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#f2e7da] text-[12px] font-bold text-[#704316]">
                        {order.customerName.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <p className="text-[12px] font-extrabold text-[#302319]">{order.customerName}</p>
                      <p className="mt-0.5 text-[10px] text-[#604f40]">{order.email}</p>
                    </div>
                  </div>
                </td>
                <td className="px-2 py-3 text-[11px] font-bold text-[#302319]">
                  {new Date(`${order.date}T12:00:00`).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                  <br />
                  <span className="font-medium text-[#604f40]">{order.time}</span>
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center">
                    {order.items.slice(0, 2).map((item, index) => (
                      item.image ? (
                        <img
                          key={`${item.name}-${index}`}
                          src={item.image}
                          alt={item.name}
                          className={`h-12 w-12 rounded-[7px] border border-white bg-[#f4eadc] object-contain ${
                            index > 0 ? "-ml-2" : ""
                          }`}
                        />
                      ) : (
                        <span
                          key={`${item.name}-${index}`}
                          aria-label={item.name}
                          className={`grid h-12 w-12 place-items-center rounded-[7px] border border-white bg-[#fff1dc] font-display text-lg font-bold text-[#704316] ${
                            index > 0 ? "-ml-2" : ""
                          }`}
                        >
                          {item.name.slice(0, 1)}
                        </span>
                      )
                    ))}
                    {order.items.length > 2 && (
                      <span className="grid h-12 w-12 -ml-2 place-items-center rounded-[7px] border border-white bg-[#fff1dc] text-[11px] font-extrabold">
                        +{order.items.length - 2}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">
                  Rs. {order.amount.toLocaleString("en-PK")}
                </td>
                <td className="px-2 py-3"><PaymentBadge payment={order.payment} /></td>
                <td className="px-2 py-3">
                  <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${status.className}`}>
                    <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
                    {order.status}
                  </span>
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-2" ref={openMenuId === order.id ? menuRef : undefined}>
                    <button
                      type="button"
                      onClick={() => onView(order)}
                      aria-label={`View order ${order.id}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                    >
                      <Eye size={17} aria-hidden="true" />
                    </button>
                    <div className="relative">
                      <button
                        type="button"
                        aria-label={`More actions for order ${order.id}`}
                        aria-expanded={openMenuId === order.id}
                        onClick={() => onOpenMenu(openMenuId === order.id ? null : order.id)}
                        className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                      >
                        <MoreHorizontal size={18} aria-hidden="true" />
                      </button>
                      {openMenuId === order.id && (
                        <div className="absolute right-0 top-full z-20 mt-1 w-44 rounded-[10px] border border-[#eadbc8] bg-white p-1 shadow-lg">
                          <button type="button" onClick={() => onView(order)} className="block w-full rounded-md px-3 py-2 text-left text-[12px] font-bold hover:bg-[#f7eadb]">View Details</button>
                          {["Approved", "Rejected", "Processing", "Shipped", "Delivered"].map((statusName) => (
                            <button
                              key={statusName}
                              type="button"
                              onClick={() => onStatusChange(order.id, statusName)}
                              className="block w-full rounded-md px-3 py-2 text-left text-[12px] font-bold hover:bg-[#f7eadb]"
                            >
                              Mark as {statusName}
                            </button>
                          ))}
                          {order.status !== "Cancelled" && (
                            <button
                              type="button"
                              onClick={() => onStatusChange(order.id, "Cancelled")}
                              className="block w-full rounded-md px-3 py-2 text-left text-[12px] font-bold text-[#9b4438] hover:bg-[#fdebe7]"
                            >
                              Cancel Order
                            </button>
                          )}
                        </div>
                      )}
                    </div>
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

export default OrdersTable;
