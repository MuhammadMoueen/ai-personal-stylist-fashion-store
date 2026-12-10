import { useEffect, useMemo, useState } from "react";
import { CalendarDays, Download, Search, ShoppingCart } from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import OrdersSummaryCards from "../../components/admin/orders/OrdersSummaryCards.jsx";
import OrdersTable from "../../components/admin/orders/OrdersTable.jsx";
import OrderDetailsModal from "../../components/admin/orders/OrderDetailsModal.jsx";
import { apiRequest } from "../../lib/apiClient.js";

const PAGE_SIZE = 10;

function mapAdminOrder(order) {
  const createdAt = new Date(order.created_at);
  return {
    id: order.order_number,
    serverId: order.id,
    customerName: order.full_name || "Customer",
    email: order.email || "",
    date: order.created_at.slice(0, 10),
    time: createdAt.toLocaleTimeString("en-PK", {
      hour: "2-digit",
      minute: "2-digit",
    }),
    items: order.items.map((item) => ({
      name: item.product_name,
      image: item.product_image_url || "",
      quantity: item.quantity,
      color: item.color,
      size: item.size,
    })),
    amount: Number(order.total),
    payment: order.payment_method || "Unknown",
    paymentStatus: order.payment_status || "",
    paymentReference: order.payment_reference || "",
    status: order.status,
    shippingAddress: order.shipping_address,
    city: order.city,
    province: order.province,
    postalCode: order.postal_code,
  };
}

async function loadAllAdminOrders(signal) {
  let page = await apiRequest("/admin/orders/?page_size=100", { signal });
  const orders = [];
  while (page) {
    orders.push(...(page.results || []));
    if (!page.next) break;
    page = await apiRequest(page.next, { signal });
  }
  return orders.map(mapAdminOrder);
}

function AdminOrdersPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All Status");
  const [paymentFilter, setPaymentFilter] = useState("All Payment");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [openMenuId, setOpenMenuId] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    loadAllAdminOrders(controller.signal)
      .then((loadedOrders) => {
        if (controller.signal.aborted) return;
        setOrders(loadedOrders);
        setLoadError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) setLoadError(error.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, []);

  const filteredOrders = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return orders.filter((order) => {
      const matchesSearch =
        !normalizedSearch ||
        order.id.toLowerCase().includes(normalizedSearch) ||
        order.customerName.toLowerCase().includes(normalizedSearch) ||
        order.email.toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "All Status" || order.status === statusFilter;
      const matchesPayment =
        paymentFilter === "All Payment" ||
        order.payment === paymentFilter;
      const matchesDate =
        (!startDate || order.date >= startDate) &&
        (!endDate || order.date <= endDate);
      return matchesSearch && matchesStatus && matchesPayment && matchesDate;
    });
  }, [orders, search, statusFilter, paymentFilter, startDate, endDate]);

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  useEffect(() => {
    if (!selectedOrder) return undefined;
    const handleEscape = (event) => {
      if (event.key === "Escape") setSelectedOrder(null);
    };
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [selectedOrder]);

  const toggleOne = (orderId) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  const toggleAll = (displayedOrders) => {
    setSelectedIds((current) => {
      const next = new Set(current);
      const allSelected = displayedOrders.every((order) => next.has(order.id));
      displayedOrders.forEach((order) => {
        if (allSelected) next.delete(order.id);
        else next.add(order.id);
      });
      return next;
    });
  };

  const changeStatus = async (orderId, status) => {
    const selected = orders.find((order) => order.id === orderId);
    if (!selected) return;
    setOpenMenuId(null);
    setActionError("");
    try {
      const updated = await apiRequest(
        `/admin/orders/${selected.serverId}/status/`,
        { method: "PATCH", body: { status } },
      );
      const mappedOrder = mapAdminOrder(updated);
      setOrders((current) =>
        current.map((order) => (order.id === orderId ? mappedOrder : order)),
      );
      setSelectedOrder((current) =>
        current?.id === orderId ? mappedOrder : current,
      );
    } catch (error) {
      setActionError(`Order status could not be updated: ${error.message}`);
    }
  };

  const confirmStatusChange = (orderId, status) => {
    if (status === "Cancelled" && !window.confirm("Cancel this order?")) return;
    if (status === "Approved" && !window.confirm("Approve this order?")) return;
    if (status === "Rejected" && !window.confirm("Reject this order?")) return;
    changeStatus(orderId, status);
  };

  const exportCsv = () => {
    const headers = [
      "Order ID",
      "Customer",
      "Email",
      "Date",
      "Time",
      "Amount",
      "Payment",
      "Status",
    ];
    const rows = filteredOrders.map((order) => [
      `#${order.id}`,
      order.customerName,
      order.email,
      order.date,
      order.time,
      order.amount,
      order.payment,
      order.status,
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
    link.download = "admin-orders.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const startIndex =
    filteredOrders.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIndex = Math.min(safePage * PAGE_SIZE, filteredOrders.length);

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
        activeItem="Orders"
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Orders"
          subtitle="Manage, track, and process customer orders."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-[#fff1d9] text-[#704316]">
              <ShoppingCart size={23} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-[30px] font-bold leading-tight text-[#302319]">
                Orders
              </h1>
              <p className="text-[12px] text-[#604f40]">
                Manage, track, and process customer orders.
              </p>
            </div>
          </div>

          <OrdersSummaryCards orders={orders} />

          <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3 shadow-[0_3px_10px_rgba(73,45,20,.035)]">
            <div className="grid gap-2 md:grid-cols-[minmax(220px,1fr)_150px_150px] xl:grid-cols-[minmax(220px,1fr)_150px_150px_minmax(310px,.8fr)_auto]">
              <label className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                <Search size={18} className="shrink-0 text-[#604f40]" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search by order ID, customer name, or email..."
                  className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                />
              </label>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by order status"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#302319]"
              >
                {["All Status", "Pending", "Approved", "Rejected", "Processing", "Shipped", "Delivered", "Cancelled"].map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
              <select
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Filter by payment method"
                className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold text-[#302319]"
              >
                {[
                  { value: "All Payment", label: "All Payment" },
                  { value: "Safepay", label: "Safepay (historical)" },
                  { value: "Cash on Delivery", label: "Cash on Delivery" },
                  { value: "COD", label: "COD" },
                  { value: "Card", label: "Card" },
                  { value: "Easypaisa", label: "Easypaisa" },
                  { value: "JazzCash", label: "JazzCash" },
                ].map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <div className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                <CalendarDays size={17} className="shrink-0 text-[#704316]" aria-hidden="true" />
                <input
                  type="date"
                  aria-label="Start date"
                  value={startDate}
                  onChange={(event) => {
                    setStartDate(event.target.value);
                    setCurrentPage(1);
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[11px] font-bold outline-none"
                />
                <span className="text-[11px]">–</span>
                <input
                  type="date"
                  aria-label="End date"
                  value={endDate}
                  onChange={(event) => {
                    setEndDate(event.target.value);
                    setCurrentPage(1);
                  }}
                  className="min-w-0 flex-1 bg-transparent text-[11px] font-bold outline-none"
                />
              </div>
              <button
                type="button"
                onClick={exportCsv}
                className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-4 text-[12px] font-extrabold text-white"
              >
                <Download size={17} aria-hidden="true" />
                Export
              </button>
            </div>

            {selectedIds.size > 0 && (
              <div className="mt-3 flex items-center justify-between rounded-[9px] border border-[#eadbc7] bg-[#fff3df] px-3 py-2">
                <p className="text-[12px] font-bold text-[#704316]">
                  {selectedIds.size} order{selectedIds.size === 1 ? "" : "s"} selected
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

            {isLoading && (
              <p className="px-3 py-8 text-center text-sm text-[#604f40]" role="status">
                Loading orders...
              </p>
            )}
            {loadError && (
              <p className="m-3 rounded-xl border border-[#d8a39a] bg-[#fff3f0] p-4 text-sm text-[#8e352b]" role="alert">
                Orders could not be loaded: {loadError}
              </p>
            )}
            {actionError && (
              <p className="m-3 rounded-xl border border-[#d8a39a] bg-[#fff3f0] p-4 text-sm text-[#8e352b]" role="alert">
                {actionError}
              </p>
            )}
            {!isLoading && !loadError && pageOrders.length === 0 ? (
              <p className="px-3 py-10 text-center text-sm text-[#604f40]">
                No orders match the selected filters.
              </p>
            ) : !isLoading && !loadError ? (
              <OrdersTable
                orders={pageOrders}
                selectedIds={selectedIds}
                onToggleOne={toggleOne}
                onToggleAll={toggleAll}
                onView={setSelectedOrder}
                onStatusChange={confirmStatusChange}
                openMenuId={openMenuId}
                onOpenMenu={setOpenMenuId}
              />
            ) : null}

            <footer className="flex flex-col gap-3 border-t border-[#eee5d7] px-1 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[12px] font-bold text-[#604f40]">
                Showing {startIndex} - {endIndex} of {filteredOrders.length} orders
              </p>
              <nav className="flex items-center gap-1" aria-label="Orders pagination">
                <button
                  type="button"
                  disabled={safePage === 1}
                  onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] text-[#604f40] disabled:opacity-40"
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
                          : "border border-[#eadbc7] text-[#604f40]"
                      }`}
                    >
                      {page}
                    </button>
                  ) : (
                    <span key={`${page}-${index}`} className="grid h-9 w-7 place-items-center text-[12px]">
                      …
                    </span>
                  ),
                )}
                <button
                  type="button"
                  disabled={safePage === totalPages}
                  onClick={() =>
                    setCurrentPage((page) => Math.min(totalPages, page + 1))
                  }
                  className="grid h-9 w-9 place-items-center rounded-[7px] border border-[#eadbc7] text-[#604f40] disabled:opacity-40"
                  aria-label="Next page"
                >
                  ›
                </button>
              </nav>
            </footer>
          </section>
        </div>
      </main>

      <OrderDetailsModal
        order={selectedOrder}
        onClose={() => setSelectedOrder(null)}
      />
    </div>
  );
}

export default AdminOrdersPage;
