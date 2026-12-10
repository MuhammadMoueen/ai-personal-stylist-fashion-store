import { CheckCircle2, Clock3, Package, Truck, XCircle } from "lucide-react";

const icons = {
  package: Package,
  clock: Clock3,
  truck: Truck,
  check: CheckCircle2,
  cancel: XCircle,
};

function OrdersSummaryCards({ orders }) {
  const summary = [
    { label: "Total Orders", value: orders.length, icon: "package" },
    {
      label: "Processing",
      value: orders.filter((order) => order.status === "Processing").length,
      icon: "clock",
    },
    {
      label: "Approved",
      value: orders.filter((order) => order.status === "Approved").length,
      icon: "check",
    },
    {
      label: "Shipped",
      value: orders.filter((order) => order.status === "Shipped").length,
      icon: "truck",
    },
    {
      label: "Delivered",
      value: orders.filter((order) => order.status === "Delivered").length,
      icon: "check",
    },
    {
      label: "Cancelled",
      value: orders.filter((order) => order.status === "Cancelled").length,
      icon: "cancel",
    },
  ];

  return (
    <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5" aria-label="Order summary">
      {summary.map(({ label, value, icon }) => {
        const Icon = icons[icon];
        return (
          <article
            key={label}
            className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]"
          >
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#a66b24]">
              <Icon size={26} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
              <p className="mt-1 flex items-end gap-2 text-[22px] font-extrabold leading-none text-[#241a11]">
                {value.toLocaleString("en-PK")}
              </p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

export default OrdersSummaryCards;
