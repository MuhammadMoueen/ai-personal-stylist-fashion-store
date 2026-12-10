import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import CustomerSummaryCards from "../../components/admin/customers/CustomerSummaryCards.jsx";
import CustomersTable from "../../components/admin/customers/CustomersTable.jsx";
import CustomerFormModal from "../../components/admin/customers/CustomerFormModal.jsx";
import CustomerDetailsModal from "../../components/admin/customers/CustomerDetailsModal.jsx";
import customerAvatar from "../../assets/profile/1.webp";
import { apiRequest } from "../../lib/apiClient.js";

const PAGE_SIZE = 10;

function AdminCustomersPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [customers, setCustomers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Customers");
  const [timeFilter, setTimeFilter] = useState("All Time");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [formOpen, setFormOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadCustomers = async () => {
      try {
        let next = "/admin/customers/?page_size=100";
        const loaded = [];
        while (next) {
          const page = await apiRequest(next, { signal: controller.signal });
          const records = Array.isArray(page) ? page : page.results || [];
          loaded.push(...records.map((customer) => ({
            id: customer.id,
            name: customer.full_name || `${customer.first_name} ${customer.last_name}`.trim() || customer.username,
            email: customer.email,
            phone: customer.phone || "",
            orders: customer.order_count || 0,
            totalSpent: 0,
            status: customer.is_active ? "Active" : "Inactive",
            joinedDate: customer.date_joined?.slice(0, 10) || "",
            avatar: customerAvatar,
          })));
          next = Array.isArray(page) ? null : page.next;
        }
        if (!controller.signal.aborted) {
          setCustomers(loaded);
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    loadCustomers();
    return () => controller.abort();
  }, []);

  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    const now = new Date("2026-11-30T12:00:00");
    return customers.filter((customer) => {
      const matchesSearch =
        !query ||
        customer.name.toLowerCase().includes(query) ||
        customer.email.toLowerCase().includes(query) ||
        customer.phone.toLowerCase().includes(query);
      const matchesStatus =
        statusFilter === "All Customers" ||
        customer.status === statusFilter;

      const joined = new Date(`${customer.joinedDate}T12:00:00`);
      const ageInDays = Math.floor((now - joined) / (1000 * 60 * 60 * 24));
      const matchesTime =
        timeFilter === "All Time" ||
        (timeFilter === "Last 30 Days" && ageInDays <= 30) ||
        (timeFilter === "Last 90 Days" && ageInDays <= 90) ||
        (timeFilter === "This Year" && joined.getFullYear() === 2026);

      return matchesSearch && matchesStatus && matchesTime;
    });
  }, [customers, search, statusFilter, timeFilter]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredCustomers.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const pageCustomers = filteredCustomers.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const startIndex =
    filteredCustomers.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredCustomers.length);

  const toggleOne = (customerId) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(customerId)) next.delete(customerId);
      else next.add(customerId);
      return next;
    });
  };

  const toggleAll = (displayedCustomers) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = displayedCustomers.every((customer) =>
        next.has(customer.id),
      );
      displayedCustomers.forEach((customer) => {
        if (allSelected) next.delete(customer.id);
        else next.add(customer.id);
      });
      return next;
    });
  };

  const openAdd = () => {
    setEditingCustomer(null);
    setFormOpen(true);
  };

  const openEdit = (customer) => {
    setEditingCustomer(customer);
    setFormOpen(true);
  };

  const saveCustomer = async (values) => {
    try {
      const body = {
        full_name: values.name,
        email: values.email,
        phone: values.phone,
        is_active: values.status === "Active",
      };
      const saved = editingCustomer
        ? await apiRequest(`/admin/customers/${editingCustomer.id}/`, { method: "PATCH", body })
        : await apiRequest("/admin/customers/", { method: "POST", body });
      const mapped = {
        id: saved.id,
        name: saved.full_name || `${saved.first_name} ${saved.last_name}`.trim() || saved.username,
        email: saved.email,
        phone: saved.phone || "",
        orders: saved.order_count || 0,
        totalSpent: 0,
        status: saved.is_active ? "Active" : "Inactive",
        joinedDate: saved.date_joined?.slice(0, 10) || new Date().toISOString().slice(0, 10),
        avatar: customerAvatar,
      };
      setCustomers((current) => editingCustomer
        ? current.map((customer) => customer.id === mapped.id ? mapped : customer)
        : [mapped, ...current]);
      setFeedback(`${values.name} ${editingCustomer ? "updated" : "added"} successfully.`);
    } catch (error) {
      setFeedback(error.message || "Customer could not be saved.");
      return;
    }
    setFormOpen(false);
    setEditingCustomer(null);
  };

  const deleteCustomer = async (customer) => {
    if (!window.confirm(`Delete ${customer.name}?`)) return;
    try {
      await apiRequest(`/admin/customers/${customer.id}/`, { method: "DELETE" });
      setCustomers((current) =>
        current.filter((item) => item.id !== customer.id),
      );
      setSelectedIds((current) => {
        const next = new Set(current);
        next.delete(customer.id);
        return next;
      });
      setFeedback(`${customer.name} deleted.`);
    } catch (error) {
      setFeedback(error.message || "Customer could not be deleted.");
    }
  };

  const exportCsv = () => {
    const headers = [
      "Customer Name",
      "Email",
      "Phone",
      "Orders",
      "Total Spent",
      "Status",
      "Joined Date",
    ];
    const rows = filteredCustomers.map((customer) => [
      customer.name,
      customer.email,
      customer.phone,
      customer.orders,
      customer.totalSpent,
      customer.status,
      customer.joinedDate,
    ]);
    const csv = [headers, ...rows]
      .map((row) =>
        row
          .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "admin-customers.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const pageNumbers = [];
  if (totalPages <= 5) {
    for (let page = 1; page <= totalPages; page += 1) pageNumbers.push(page);
  } else {
    pageNumbers.push(1);
    if (safePage > 3) pageNumbers.push("left-ellipsis");
    for (
      let page = Math.max(2, safePage - 1);
      page <= Math.min(totalPages - 1, safePage + 1);
      page += 1
    ) {
      pageNumbers.push(page);
    }
    if (safePage < totalPages - 2) pageNumbers.push("right-ellipsis");
    pageNumbers.push(totalPages);
  }

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Customers"
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Customers"
          subtitle="Manage your store customers, view details, and activity."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {feedback && (
            <div
              role="status"
              className="mb-4 flex items-center justify-between rounded-[10px] border border-[#dfc89e] bg-[#fff3dc] px-4 py-3 text-[12px] font-bold text-[#704316]"
            >
              <span>{feedback}</span>
              <button type="button" onClick={() => setFeedback("")}>Close</button>
            </div>
          )}

          {loadError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              Customers could not be loaded: {loadError}
            </p>
          )}
          {isLoading && (
            <p role="status" className="mb-4 text-[12px] font-bold text-[#604f40]">Loading customers...</p>
          )}
          <CustomerSummaryCards customers={customers} />

          <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
            <div className="grid gap-2 md:grid-cols-[minmax(220px,1fr)_150px_150px_auto_auto]">
              <label className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by name, email, or phone..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter customers by status"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
              >
                {["All Customers", "Active", "Inactive"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <select
                value={timeFilter}
                onChange={(event) => {
                  setTimeFilter(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter customers by time range"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
              >
                {["All Time", "Last 30 Days", "Last 90 Days", "This Year"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={exportCsv}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-4 text-[12px] font-extrabold text-[#704316]"
              >
                <Download size={17} aria-hidden="true" />
                Export
              </button>
              <button
                type="button"
                onClick={openAdd}
                className="flex h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-[9px] bg-[#704316] px-4 text-[12px] font-extrabold text-white"
              >
                <span className="text-[18px]" aria-hidden="true">+</span>
                Add Customer
              </button>
            </div>

            {selectedIds.size > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-[9px] border border-[#eadbc7] bg-[#fff3df] px-3 py-2">
                <p className="text-[12px] font-bold text-[#704316]">
                  {selectedIds.size} customer{selectedIds.size === 1 ? "" : "s"} selected
                </p>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="text-[12px] font-bold text-[#704316] underline"
                >
                  Clear selection
                </button>
              </div>
            )}

            <CustomersTable
              customers={pageCustomers}
              selectedIds={selectedIds}
              onToggleOne={toggleOne}
              onToggleAll={toggleAll}
              onView={setViewingCustomer}
              onEdit={openEdit}
              onDelete={deleteCustomer}
            />

            <footer className="flex flex-col gap-3 border-t border-[#eee5d7] px-1 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] font-bold text-[#604f40]">
                Showing {startIndex} - {endIndex} of {filteredCustomers.length} customers
              </p>
              <nav className="flex items-center gap-1" aria-label="Customers pagination">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40"
                  aria-label="Previous page"
                >
                  ‹
                </button>
                {pageNumbers.map((page, index) =>
                  typeof page === "number" ? (
                    <button
                      key={page}
                      type="button"
                      onClick={() => setCurrentPage(page)}
                      aria-current={safePage === page ? "page" : undefined}
                      className={`grid h-9 w-9 place-items-center rounded-[7px] text-[12px] font-extrabold ${
                        safePage === page
                          ? "bg-[#704316] text-white"
                          : "border border-[#eadbc7]"
                      }`}
                    >
                      {page}
                    </button>
                  ) : (
                    <span key={`${page}-${index}`} className="grid h-9 w-7 place-items-center text-[12px]">…</span>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] disabled:opacity-40"
                  aria-label="Next page"
                >
                  ›
                </button>
              </nav>
            </footer>
          </section>
        </div>
      </main>

      <CustomerFormModal
        key={editingCustomer?.id ?? "add-customer"}
        open={formOpen}
        customer={editingCustomer}
        onClose={() => {
          setFormOpen(false);
          setEditingCustomer(null);
        }}
        onSave={saveCustomer}
        existingEmails={customers.map((customer) => customer.email)}
      />
      <CustomerDetailsModal
        customer={viewingCustomer}
        onClose={() => setViewingCustomer(null)}
      />
    </div>
  );
}

export default AdminCustomersPage;
