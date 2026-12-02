import { useState } from "react";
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

function AdminDashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader onOpenSidebar={() => setSidebarOpen(true)} />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-7 lg:px-8" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          <AdminSummaryCards />

          <div className="mt-5 grid min-w-0 gap-4 xl:grid-cols-[minmax(480px,1.02fr)_minmax(480px,1.08fr)]">
            <SalesOverview />
            <RecentOrdersCard />
          </div>

          <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2 xl:grid-cols-[minmax(280px,.72fr)_minmax(280px,.72fr)_minmax(330px,.94fr)]">
            <TopSellingProductsCard />
            <QuickActionsCard />
            <RecentActivityCard />
          </div>
        </div>
      </main>
    </div>
  );
}

export default AdminDashboardPage;
