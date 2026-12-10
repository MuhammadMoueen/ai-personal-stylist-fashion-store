import { CheckCircle2, Clock3, PackageSearch, ShoppingCart, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { resolveMediaUrl } from "../../lib/apiClient.js";

const statusConfig = {
  Pending: { icon: Clock3, className: "bg-[#fff0c9] text-[#8a6519]" },
  Processing: { icon: Clock3, className: "bg-[#fff0c9] text-[#8a6519]" },
  Shipped: { icon: Truck, className: "bg-[#e7e8ff] text-[#5556a8]" },
  Delivered: { icon: CheckCircle2, className: "bg-[#ddf3df] text-[#2c7a43]" },
};

export function RecentOrdersCard({
  orders = [],
  isLoading = false,
  hasError = false,
}) {
  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
          <ShoppingCart size={23} className="text-[#a66b24]" aria-hidden="true" />
          Recent Orders
        </h2>
        <Link to="/admin/orders" className="text-[11px] font-extrabold text-[#a66b24] hover:text-[#704316]">
          View All →
        </Link>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse text-left">
          <thead>
            <tr className="border-b border-[#f0e5d6] text-[11px] font-bold text-[#604f40]">
              <th className="pb-3 pr-3">Order #</th>
              <th className="pb-3 pr-3">Customer</th>
              <th className="pb-3 pr-3">Amount</th>
              <th className="pb-3">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => {
              const status = statusConfig[order.status] || statusConfig.Pending;
              const StatusIcon = status.icon;
              return (
                <tr key={order.id} className="border-b border-[#f5eee4] last:border-b-0">
                  <td className="py-3 pr-3 text-[12px] font-extrabold text-[#302319]">#{order.order_number}</td>
                  <td className="py-3 pr-3 text-[12px] font-bold text-[#302319]">{order.customer}</td>
                  <td className="py-3 pr-3 text-[12px] font-extrabold text-[#302319]">
                    Rs. {Number(order.total || 0).toLocaleString("en-PK")}
                  </td>
                  <td className="py-3">
                    <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold ${status.className}`}>
                      <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
                      {order.status}
                    </span>
                  </td>
                </tr>
              );
            })}
            {!isLoading && orders.length === 0 && (
              <tr>
                <td colSpan="4" className="py-8 text-center text-[12px] text-[#604f40]">
                  {hasError
                    ? "Order data is unavailable."
                    : "No orders have been placed yet."}
                </td>
              </tr>
            )}
            {isLoading && (
              <tr>
                <td colSpan="4" className="py-8 text-center text-[12px] text-[#604f40]">
                  Loading orders…
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export function TopSellingProductsCard({
  products = [],
  isLoading = false,
  hasError = false,
}) {
  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-[#302319]">
          <PackageSearch size={23} className="text-[#a66b24]" aria-hidden="true" />
          Top Selling Products
        </h2>
        <Link to="/admin/products" className="text-[11px] font-extrabold text-[#a66b24] hover:text-[#704316]">
          View All →
        </Link>
      </div>
      <div className="mt-4 grid gap-2">
        {products.map((product) => (
          <div key={product.name} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 border-b border-[#f3eadc] pb-3 last:border-b-0 last:pb-0">
            {product.image ? (
              <img src={resolveMediaUrl(product.image)} alt={product.name} className="h-[64px] w-[64px] rounded-[9px] bg-[#f4eadc] object-contain" />
            ) : (
              <span className="grid h-[64px] w-[64px] place-items-center rounded-[9px] bg-[#f4eadc] text-[#a66b24]">
                <PackageSearch size={24} aria-hidden="true" />
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold text-[#302319]">{product.name}</p>
              <p className="mt-1 text-[11px] font-semibold text-[#604f40]">
                {Number(product.quantity_sold || 0).toLocaleString("en-PK")} sold · PKR {Number(product.revenue || 0).toLocaleString("en-PK")}
              </p>
            </div>
            <p className="text-[12px] font-extrabold text-[#302319]">
              {product.price ? `Rs. ${Number(product.price).toLocaleString("en-PK")}` : ""}
            </p>
          </div>
        ))}
        {!isLoading && products.length === 0 && (
          <p className="py-8 text-center text-[12px] text-[#604f40]">
            {hasError
              ? "Product sales data is unavailable."
              : "No paid product sales are available for this period."}
          </p>
        )}
        {isLoading && (
          <p className="py-8 text-center text-[12px] text-[#604f40]">Loading sales…</p>
        )}
      </div>
    </article>
  );
}
