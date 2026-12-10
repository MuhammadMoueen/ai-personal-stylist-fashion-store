import { Coins, Layers, ShoppingBag, Users } from "lucide-react";

const icons = {
  "shopping-bag": ShoppingBag,
  users: Users,
  layers: Layers,
  coins: Coins,
};

function formatCurrency(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-PK", {
    maximumFractionDigits: 0,
  })}`;
}

function AdminSummaryCards({ summary, isLoading }) {
  const cards = [
    {
      label: "Total Orders",
      value: summary?.total_orders ?? "—",
      caption: "All-time orders",
      icon: "shopping-bag",
    },
    {
      label: "Total Customers",
      value: summary?.total_customers ?? "—",
      caption: "Registered customers",
      icon: "users",
    },
    {
      label: "Total Products",
      value: summary?.total_products ?? "—",
      caption: "Catalog products",
      icon: "layers",
    },
    {
      label: "Net Revenue",
      value: summary ? formatCurrency(summary.net_sales) : "—",
      caption: "Paid sales less refunds",
      icon: "coins",
    },
  ];

  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Store summary">
      {cards.map(({ label, value, caption, icon }) => {
        const Icon = icons[icon];
        return (
          <article
            key={label}
            className="flex min-h-[116px] items-center justify-between rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] px-5 shadow-[0_3px_10px_rgba(73,45,20,.035)]"
          >
            <div className="flex items-center gap-3">
              <span className="grid h-[50px] w-[50px] shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#a66b1c]">
                <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[13px] font-extrabold text-[#3a2d20]">{label}</p>
                <p className="mt-1 text-[27px] font-extrabold leading-none text-[#241a11]">
                  {isLoading ? "…" : value}
                </p>
              </div>
            </div>
            <div className="ml-2 self-end pb-5 text-right">
              <p className="max-w-[100px] text-[10px] leading-relaxed text-[#725f4b]">
                {caption}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default AdminSummaryCards;
