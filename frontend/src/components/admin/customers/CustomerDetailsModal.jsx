import { CheckCircle2, Clock3, X } from "lucide-react";

function CustomerDetailsModal({ customer, onClose }) {
  if (!customer) return null;
  const active = customer.status === "Active";

  return (
    <div
      className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-details-heading"
        className="w-full max-w-[520px] rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5 shadow-[0_24px_70px_rgba(35,19,7,.32)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={customer.avatar}
              alt=""
              className="h-[58px] w-[58px] rounded-full object-cover"
            />
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-[.7px] text-[#704316]">Customer Details</p>
              <h2 id="customer-details-heading" className="mt-1 font-display text-[24px] font-bold text-[#302319]">
                {customer.name}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customer details"
            className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8] text-[#604a36]"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid gap-3 rounded-[14px] border border-[#eee3d5] p-4 sm:grid-cols-2">
          {[
            ["Email", customer.email],
            ["Phone", customer.phone],
            ["Total Orders", String(customer.orders)],
            ["Total Spent", `Rs. ${customer.totalSpent.toLocaleString("en-PK")}`],
            ["Joined Date", new Date(`${customer.joinedDate}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })],
          ].map(([label, value]) => (
            <div key={label}>
              <p className="text-[11px] font-bold text-[#604f40]">{label}</p>
              <p className="mt-1 text-[13px] font-extrabold text-[#302319]">{value}</p>
            </div>
          ))}
          <div>
            <p className="text-[11px] font-bold text-[#604f40]">Status</p>
            <p className={`mt-1 flex items-center gap-1.5 text-[13px] font-extrabold ${active ? "text-[#2c7a43]" : "text-[#986619]"}`}>
              {active ? <CheckCircle2 size={16} /> : <Clock3 size={16} />}
              {customer.status}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

export default CustomerDetailsModal;
