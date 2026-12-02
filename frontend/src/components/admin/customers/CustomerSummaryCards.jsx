import { ShoppingCart, UserPlus, UserRound, UserX } from "lucide-react";
import { adminCustomerSummary } from "../../../data/adminCustomersData.js";

const icons = {
  users: UserRound,
  "user-plus": UserPlus,
  cart: ShoppingCart,
  inactive: UserX,
};

function CustomerSummaryCards() {
  return (
    <section className="grid grid-cols-2 gap-3 xl:grid-cols-4" aria-label="Customer summary">
      {adminCustomerSummary.map(({ label, value, change, icon }) => {
        const Icon = icons[icon];
        return (
          <article
            key={label}
            className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#a66b24]">
              <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
              <p className="mt-1 flex items-end gap-2 text-[22px] font-extrabold leading-none text-[#241a11]">
                {value}
                {change && (
                  <span className="pb-[2px] text-[10px] text-[#279c58]">↑ {change}</span>
                )}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default CustomerSummaryCards;
