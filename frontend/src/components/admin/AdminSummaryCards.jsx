import { Coins, Layers, ShoppingBag, Users } from "lucide-react";
import { adminSummaryCards } from "../../data/adminDashboardData.js";

const icons = {
  "shopping-bag": ShoppingBag,
  users: Users,
  layers: Layers,
  coins: Coins,
};

function AdminSummaryCards() {
  return (
    <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4" aria-label="Store summary">
      {adminSummaryCards.map(({ label, value, change, icon }) => {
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
                <p className="mt-1 text-[27px] font-extrabold leading-none text-[#241a11]">{value}</p>
              </div>
            </div>
            <div className="ml-2 self-end pb-5 text-right">
              <p className="text-[12px] font-extrabold text-[#259c58]">
                <span aria-hidden="true">↑ </span>{change}
              </p>
              <p className="mt-1 whitespace-nowrap text-[10px] text-[#725f4b]">vs. last 30 days</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default AdminSummaryCards;
