import {
  Package,
  Sparkles,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
export function TopSellingProductsCard({ products = [] }) {
  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Package size={21} className="text-[#704316]" aria-hidden="true" />
        Top Selling Products
      </h2>
      <div className="mt-3 grid gap-2.5">
        {products.length === 0 ? (
          <p className="text-[11px] font-bold text-[#604f40]">No paid product sales in this period.</p>
        ) : products.map((product) => (
          <div
            key={product.product_id || product.name}
            className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2"
          >
            <img
              src={product.image || ""}
              alt={product.name}
              className="h-[48px] w-[48px] rounded-[8px] bg-[#f4eadc] object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-extrabold text-[#302319]">
                {product.name}
              </p>
              <p className="mt-0.5 text-[10px] text-[#604f40]">              {product.quantity_sold || 0} sold</p>
            </div>
            <p className="text-[11px] font-extrabold text-[#302319]">
              {product.revenue ? `Rs. ${Number(product.revenue).toLocaleString("en-PK")}` : ""}
            </p>
          </div>
        ))}
      </div>
    </article>
  );
}

export function CustomersGrowthCard({ totalCustomers = 0 }) {

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Users size={21} className="text-[#704316]" aria-hidden="true" />
        Customers Growth
      </h2>
      <div className="mt-3 flex items-end gap-2">
        <p className="text-[26px] font-extrabold leading-none text-[#241a11]">
          {Number(totalCustomers).toLocaleString("en-PK")}
        </p>
      </div>
    </article>
  );
}

export function AIStylistPerformanceCard() {
  const rows = [
    { label: "Recommendation history", value: "Authenticated records", icon: UserPlus },
    { label: "Live provider", value: "Configuration-dependent", icon: Sparkles },
  ];

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Sparkles size={21} className="text-[#704316]" aria-hidden="true" />
        AI Stylist Performance
      </h2>
      <div className="mt-3 grid gap-2.5">
        {rows.map(({ label, value, icon: Icon }) => (
          <div key={label} className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-2">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p className="text-[11px] font-extrabold text-[#302319]">{label}</p>
            <div className="text-right">
              <p className="text-[12px] font-extrabold text-[#302319]">{value}</p>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export function KeyInsightsCard() {
  const insights = [
    { icon: TrendingUp, text: "Analytics values come from paid and recorded orders." },
    { icon: Users, text: "Customer totals reflect active customer accounts." },
    { icon: Sparkles, text: "AI metrics are not generated from unsupported estimates." },
    { icon: Package, text: "Top products reflect actual paid order line items." },
  ];

  return (
    <section className="mt-4 grid rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] shadow-[0_3px_10px_rgba(73,45,20,.035)] sm:grid-cols-2 lg:grid-cols-4">
      {insights.map(({ icon: Icon, text }, index) => (
        <div
          key={text}
          className={`flex min-h-[82px] items-center gap-3 px-4 py-3 ${
            index > 0 ? "sm:border-l sm:border-[#eee5d7]" : ""
          }`}
        >
          <span className="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-full bg-[#eef7e9] text-[#704316]">
            <Icon size={20} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <p className="text-[11px] font-extrabold leading-snug text-[#302319]">{text}</p>
        </div>
      ))}
    </section>
  );
}
