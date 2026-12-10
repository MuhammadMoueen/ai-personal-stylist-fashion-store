import { useEffect, useState } from "react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import AdminSummaryCards from "../../components/admin/AdminSummaryCards.jsx";
import SalesOverview from "../../components/admin/SalesOverview.jsx";
import {
  RecentOrdersCard,
  TopSellingProductsCard,
} from "../../components/admin/AdminTables.jsx";
import {
  QuickActionsCard,
  RecentActivityCard,
} from "../../components/admin/AdminBottomCards.jsx";
import { apiRequest, resolveMediaUrl } from "../../lib/apiClient.js";

async function fetchAll(path, signal) {
  const results = [];
  const visited = new Set();
  let next = path;
  while (next && !visited.has(next)) {
    visited.add(next);
    const page = await apiRequest(next, { signal });
    if (Array.isArray(page)) {
      results.push(...page);
      break;
    }
    results.push(...(page.results || []));
    next = page.next;
  }
  return results;
}

function AdminDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [dashboard, setDashboard] = useState({
    summary: null,
    orders: [],
    products: [],
    notifications: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadDashboard = async () => {
      try {
        const [
          summary,
          productAnalytics,
          ordersPage,
          catalogProducts,
          notificationPage,
        ] = await Promise.all([
          apiRequest("/admin/analytics/overview/", {
            signal: controller.signal,
          }),
          apiRequest("/admin/analytics/products/?range=30d&limit=5", {
            signal: controller.signal,
          }),
          apiRequest("/admin/orders/?page_size=5", {
            signal: controller.signal,
          }),
          fetchAll("/products/", controller.signal),
          apiRequest("/notifications/", { signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;
        const productsById = new Map(
          catalogProducts.map((product) => [product.id, product]),
        );
        setDashboard({
          summary,
          orders: (ordersPage.results || []).map((order) => ({
            ...order,
            customer: order.full_name || order.email || "Customer",
          })),
          products: (productAnalytics.products || []).map((product) => {
            const catalogProduct = productsById.get(product.product_id);
            return {
              ...product,
              image: resolveMediaUrl(catalogProduct?.images?.[0]?.image),
              price: catalogProduct?.effective_price || "",
            };
          }),
          notifications: Array.isArray(notificationPage)
            ? notificationPage
            : notificationPage?.results || [],
        });
        setLoadError("");
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    loadDashboard();
    return () => controller.abort();
  }, []);

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader onOpenSidebar={() => setSidebarOpen(true)} />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-7 lg:px-8" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {loadError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              Dashboard data could not be loaded: {loadError}
            </p>
          )}
          <AdminSummaryCards
            summary={dashboard.summary}
            isLoading={isLoading}
          />

          <div className="mt-5 grid min-w-0 gap-4 xl:grid-cols-[minmax(480px,1.02fr)_minmax(480px,1.08fr)]">
            <SalesOverview />
            <RecentOrdersCard
              orders={dashboard.orders}
              isLoading={isLoading}
              hasError={Boolean(loadError)}
            />
          </div>

          <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(280px,.72fr)_minmax(280px,.72fr)_minmax(330px,.94fr)]">
            <TopSellingProductsCard
              products={dashboard.products}
              isLoading={isLoading}
              hasError={Boolean(loadError)}
            />
            <QuickActionsCard />
            <RecentActivityCard
              notifications={dashboard.notifications}
              isLoading={isLoading}
              hasError={Boolean(loadError)}
            />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboardPage;
