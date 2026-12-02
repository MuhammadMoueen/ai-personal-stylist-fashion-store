import {
  Heart,
  Package,
  Sparkles,
  Target,
  TrendingUp,
  UserPlus,
  Users,
} from "lucide-react";
import { topSellingProducts } from "../../../data/adminAnalyticsData.js";

export function TopSellingProductsCard() {
  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Package size={21} className="text-[#704316]" aria-hidden="true" />
        Top Selling Products
      </h2>
      <div className="mt-3 grid gap-2.5">
        {topSellingProducts.map((product) => (
          <div
            key={product.name}
            className="grid grid-cols-[48px_minmax(0,1fr)_auto] items-center gap-2"
          >
            <img
              src={product.image}
              alt={product.name}
              className="h-[48px] w-[48px] rounded-[8px] bg-[#f4eadc] object-contain"
            />
            <div className="min-w-0">
              <p className="truncate text-[11px] font-extrabold text-[#302319]">
                {product.name}
              </p>
              <p className="mt-0.5 text-[10px] text-[#604f40]">{product.sold} sold</p>
            </div>
            <p className="text-[11px] font-extrabold text-[#302319]">{product.price}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

export function CustomersGrowthCard() {
  const bars = ["h-[38px]", "h-[48px]", "h-[58px]", "h-[66px]", "h-[76px]", "h-[92px]"];

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Users size={21} className="text-[#704316]" aria-hidden="true" />
        Customers Growth
      </h2>
      <div className="mt-3 flex items-end gap-2">
        <p className="text-[26px] font-extrabold leading-none text-[#241a11]">3,842</p>
        <p className="pb-0.5 text-[11px] font-extrabold text-[#279c58]">↑ +18.4%</p>
      </div>
      <div className="mt-5 flex h-[100px] items-end justify-between gap-2">
        {bars.map((heightClass, index) => (
          <div key={["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"][index]} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <span
              className={`${heightClass} w-full max-w-[34px] rounded-t-[6px] ${
                index === bars.length - 1 ? "bg-[#704316]" : "bg-[#e6c58f]"
              }`}
            />
            <span className="text-[10px] font-bold text-[#604f40]">
              {["Jun", "Jul", "Aug", "Sep", "Oct", "Nov"][index]}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}

export function AIStylistPerformanceCard() {
  const rows = [
    { label: "Total Style Requests", value: "8,942", growth: "+21.6%", icon: UserPlus },
    { label: "Recommendations Generated", value: "8,712", growth: "+22.9%", icon: Sparkles },
    { label: "Recommendation Accuracy", value: "96.4%", growth: "+2.6%", icon: Target },
    { label: "Customer Satisfaction", value: "4.8 / 5", growth: "+1.8%", icon: Heart },
  ];

  return (
    <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
      <h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#302319]">
        <Sparkles size={21} className="text-[#704316]" aria-hidden="true" />
        AI Stylist Performance
      </h2>
      <div className="mt-3 grid gap-2.5">
        {rows.map(({ label, value, growth, icon: Icon }) => (
          <div key={label} className="grid grid-cols-[34px_minmax(0,1fr)_auto] items-center gap-2">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
              <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <p className="text-[11px] font-extrabold text-[#302319]">{label}</p>
            <div className="text-right">
              <p className="text-[12px] font-extrabold text-[#302319]">{value}</p>
              <p className="mt-0.5 text-[9px] font-extrabold text-[#279c58]">↑ {growth}</p>
            </div>
          </div>
        ))}
      </div>
    </article>
  );
}

export function KeyInsightsCard() {
  const insights = [
    { icon: TrendingUp, text: "Sales increased by 18.6% this month." },
    { icon: Users, text: "New customers grew by 18.4% (286 new)." },
    { icon: Sparkles, text: "AI stylist usage increased by 22.9%." },
    { icon: Package, text: "Classic Blazer Jacket is the top-selling product." },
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
