import { CheckCircle2, Clock3, Edit3, Eye, Trash2 } from "lucide-react";

function CustomersTable({
  customers,
  selectedIds,
  onToggleOne,
  onToggleAll,
  onView,
  onEdit,
  onDelete,
}) {
  const allSelected =
    customers.length > 0 &&
    customers.every((customer) => selectedIds.has(customer.id));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[1040px] border-collapse text-left">
        <thead>
          <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
            <th className="w-[48px] px-3 py-3">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => onToggleAll(customers)}
                aria-label="Select all displayed customers"
                className="h-4 w-4 accent-[#704316]"
              />
            </th>
            <th className="px-2 py-3">Customer</th>
            <th className="px-2 py-3">Email</th>
            <th className="px-2 py-3">Phone</th>
            <th className="px-2 py-3">Orders</th>
            <th className="px-2 py-3">Total Spent</th>
            <th className="px-2 py-3">Status</th>
            <th className="px-2 py-3">Joined On</th>
            <th className="px-3 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {customers.map((customer) => {
            const selected = selectedIds.has(customer.id);
            const active = customer.status === "Active";
            return (
              <tr
                key={customer.id}
                className={`border-b border-[#f1e8da] last:border-b-0 ${
                  selected ? "bg-[#fff5e5]" : "hover:bg-[#fffaf4]"
                }`}
              >
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => onToggleOne(customer.id)}
                    aria-label={`Select ${customer.name}`}
                    className="h-4 w-4 accent-[#704316]"
                  />
                </td>
                <td className="px-2 py-3">
                  <div className="flex items-center gap-2">
                    <img
                      src={customer.avatar}
                      alt=""
                      className="h-9 w-9 rounded-full bg-[#f2e7da] object-cover"
                    />
                    <span className="text-[12px] font-extrabold text-[#302319]">
                      {customer.name}
                    </span>
                  </div>
                </td>
                <td className="px-2 py-3 text-[11px] font-semibold text-[#604f40]">
                  {customer.email}
                </td>
                <td className="px-2 py-3 text-[11px] font-bold text-[#604f40]">
                  {customer.phone}
                </td>
                <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">
                  {customer.orders}
                </td>
                <td className="px-2 py-3 text-[12px] font-extrabold text-[#302319]">
                  Rs. {customer.totalSpent.toLocaleString("en-PK")}
                </td>
                <td className="px-2 py-3">
                  <span
                    className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-extrabold ${
                      active
                        ? "bg-[#ddf3df] text-[#2c7a43]"
                        : "bg-[#fff0c9] text-[#986619]"
                    }`}
                  >
                    {active ? (
                      <CheckCircle2 size={14} aria-hidden="true" />
                    ) : (
                      <Clock3 size={14} aria-hidden="true" />
                    )}
                    {customer.status}
                  </span>
                </td>
                <td className="px-2 py-3 whitespace-nowrap text-[11px] font-bold text-[#604f40]">
                  {new Date(`${customer.joinedDate}T12:00:00`).toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric", year: "numeric" },
                  )}
                </td>
                <td className="px-3 py-3">
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => onView(customer)}
                      aria-label={`View ${customer.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                    >
                      <Eye size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEdit(customer)}
                      aria-label={`Edit ${customer.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#704316]"
                    >
                      <Edit3 size={15} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(customer)}
                      aria-label={`Delete ${customer.name}`}
                      className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] bg-white text-[#b24d42]"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default CustomersTable;
