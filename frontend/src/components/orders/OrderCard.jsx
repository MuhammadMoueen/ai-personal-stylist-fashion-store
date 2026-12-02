import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  PackageCheck,
  Truck,
  XCircle,
} from "lucide-react";

const statusStyles = {
  Processing: {
    icon: Clock3,
    badge: "bg-[#fff1b8] text-[#7a5a12]",
  },
  Shipped: {
    icon: Truck,
    badge: "bg-[#e8e9ff] text-[#4f4eaa]",
  },
  Delivered: {
    icon: CheckCircle2,
    badge: "bg-[#dff4e3] text-[#25743d]",
  },
  Cancelled: {
    icon: XCircle,
    badge: "bg-[#fde1df] text-[#9a3f35]",
  },
};

function OrderCard({ order, onViewDetails, onTrackOrder }) {
  const status = statusStyles[order.status] ?? statusStyles.Processing;
  const StatusIcon = status.icon;
  const visibleItems = order.items.slice(0, 3);
  const remainingCount = Math.max(order.itemCount - visibleItems.length, 0);

  return (
    <article className="grid gap-4 rounded-[16px] border border-[#eadbc8] bg-[#fffaf6] p-4 shadow-[0_4px_14px_rgba(83,48,16,.04)] sm:grid-cols-[minmax(150px,.9fr)_minmax(180px,1.15fr)_minmax(145px,.72fr)_minmax(130px,.55fr)] sm:items-center sm:gap-3 lg:px-5">
      <div className="min-w-0">
        <h2 className="text-[16px] font-extrabold text-[#302319]">
          Order #{order.orderNumber}
        </h2>
        <p className="mt-1 text-[12px] text-[#604a36]">
          Placed on {order.orderDate}
        </p>
      </div>

      <div className="flex items-center gap-2">
        {visibleItems.map((item) =>
          item.image ? (
            <img
              key={item.lineId ?? item.productId}
              src={item.image}
              alt={item.productName}
              className="h-[62px] w-[62px] rounded-[10px] border border-[#f0dfcd] bg-[#f7ead9] object-contain"
              loading="lazy"
            />
          ) : (
            <span
              key={item.lineId ?? item.productId}
              aria-label={item.productName}
              className="grid h-[62px] w-[62px] place-items-center rounded-[10px] border border-[#f0dfcd] bg-[#fff4e5] font-display text-xl font-bold text-[#704316]"
            >
              {item.productName.slice(0, 1)}
            </span>
          ),
        )}
        {remainingCount > 0 && (
          <span className="grid h-[62px] w-[62px] place-items-center rounded-[10px] border border-[#f0dfcd] bg-[#fff4e5] text-[16px] font-extrabold text-[#302319]">
            +{remainingCount}
          </span>
        )}
      </div>

      <div>
        <p className="text-[15px] font-extrabold text-[#302319]">
          Rs. {order.total.toLocaleString("en-PK")}
        </p>
        <p className="mt-1 text-[12px] text-[#604a36]">
          {order.itemCount} {order.itemCount === 1 ? "item" : "items"}
        </p>
        {order.isServerOrder && order.paymentStatus && (
          <p className="mt-1 text-[11px] text-[#604a36]">
            Payment: {order.paymentStatus}
          </p>
        )}
        <span className={`mt-3 inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold ${status.badge}`}>
          <StatusIcon size={15} strokeWidth={2} aria-hidden="true" />
          {order.status}
        </span>
      </div>

      <div className="sm:text-right">
        {order.status === "Processing" || order.status === "Shipped" ? (
          <p className="text-[12px] leading-[1.45] text-[#604a36]">
            <span className="font-bold">
              {order.isServerOrder ? "Shipping Method:" : "Estimated Delivery:"}
            </span>
            <br />
            {order.estimatedDelivery}
          </p>
        ) : (
          <p className="text-[12px] leading-[1.45] text-[#604a36]">
            <span className="font-bold">
              {order.status === "Delivered" ? "Delivered on:" : "Status:"}
            </span>
            <br />
            {order.deliveredDate ?? order.status}
          </p>
        )}

        {order.status === "Shipped" ? (
          <button
            type="button"
            onClick={() => onTrackOrder(order)}
            className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[12px] font-extrabold text-white hover:bg-[#89572a] sm:w-auto"
          >
            Track Order
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onViewDetails(order)}
            className="mt-3 inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#704316] px-4 text-[12px] font-extrabold text-white hover:bg-[#89572a] sm:w-auto"
          >
            <PackageCheck size={16} aria-hidden="true" />
            View Details
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </article>
  );
}

export default OrderCard;
