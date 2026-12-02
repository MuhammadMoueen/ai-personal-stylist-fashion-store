import { CheckCircle2, Clock3, PackageSearch, ShoppingCart, Truck } from "lucide-react";
import { Link } from "react-router-dom";
import { recentOrders, topSellingProducts } from "../../data/adminDashboardData.js";

const statusConfig = {
  Processing: { icon: Clock3, className: "bg-[#fff0c9] text-[#8a6519]" },
  Shipped: { icon: Truck, className: "bg-[#e7e8ff] text-[#5556a8]" },
  Delivered: { icon: CheckCircle2, className: "bg-[#ddf3df] text-[#2c7a43]" },
};

export function RecentOrdersCard() {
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
            {recentOrders.map((order) => {
              const status = statusConfig[order.status];
              const StatusIcon = status.icon;
              return (
                <tr key={order.number} className="border-b border-[#f5eee4] last:border-b-0">
                  <td className="py-3 pr-3 text-[12px] font-extrabold text-[#302319]">{order.number}</td>
                  <td className="py-3 pr-3 text-[12px] font-bold text-[#302319]">{order.customer}</td>
                  <td className="py-3 pr-3 text-[12px] font-extrabold text-[#302319]">{order.amount}</td>
                  <td className="py-3">
                    <span className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-extrabold ${status.className}`}>
                      <StatusIcon size={14} strokeWidth={2} aria-hidden="true" />
                      {order.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </article>
  );
}

export function TopSellingProductsCard() {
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
        {topSellingProducts.map((product) => (
          <div key={product.name} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 border-b border-[#f3eadc] pb-3 last:border-b-0 last:pb-0">
            <img src={product.image} alt={product.name} className="h-[64px] w-[64px] rounded-[9px] bg-[#f4eadc] object-contain" />
            <div className="min-w-0">
              <p className="truncate text-[12px] font-extrabold text-[#302319]">{product.name}</p>
              <p className="mt-1 text-[11px] font-semibold text-[#604f40]">{product.quantity}</p>
            </div>
            <p className="text-[12px] font-extrabold text-[#302319]">{product.price}</p>
          </div>
        ))}
      </div>
    </article>
  );
}
