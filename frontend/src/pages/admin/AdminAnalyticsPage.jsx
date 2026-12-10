import { useEffect, useState } from "react";
import {
  BarChart3,
  Box,
  CalendarDays,
  ChevronDown,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import {
  OrdersStatusChart,
  SalesOverviewChart,
} from "../../components/admin/analytics/AnalyticsCharts.jsx";
import {
  AIStylistPerformanceCard,
  CustomersGrowthCard,
  KeyInsightsCard,
  TopSellingProductsCard,
} from "../../components/admin/analytics/AnalyticsBottomCards.jsx";
import { apiRequest } from "../../lib/apiClient.js";

const tabs = [
  "Overview",
  "Sales Analytics",
  "Customer Analytics",
  "AI Stylist Analytics",
  "Product Performance",
];

const summaryIcons = {
  cart: ShoppingCart,
  bag: ShoppingBag,
  users: Users,
  sparkles: Sparkles,
};

function AdminAnalyticsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("Overview");
  const [dateRange, setDateRange] = useState(
    "Nov 1, 2026 – Nov 30, 2026",
  );
  const [rangeOpen, setRangeOpen] = useState(false);
  const [overview, setOverview] = useState(null);
  const [sales, setSales] = useState(null);
  const [products, setProducts] = useState([]);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      apiRequest("/admin/analytics/overview/", { signal: controller.signal }),
      apiRequest("/admin/analytics/sales/?range=30d", { signal: controller.signal }),
      apiRequest("/admin/analytics/products/?range=30d&limit=5", { signal: controller.signal }),
    ]).then(([overviewData, salesData, productData]) => {
      if (controller.signal.aborted) return;
      setOverview(overviewData);
      setSales(salesData);
      setProducts(productData.products || []);
      setLoadError("");
    }).catch((error) => {
      if (!controller.signal.aborted) setLoadError(error.message);
    });
    return () => controller.abort();
  }, []);

  const analyticsSummaryCards = [
    { label: "Net Sales", value: overview ? `Rs. ${Number(overview.net_sales).toLocaleString("en-PK")}` : "—", icon: "cart" },
    { label: "Total Orders", value: overview ? Number(overview.total_orders).toLocaleString("en-PK") : "—", icon: "bag" },
    { label: "Total Customers", value: overview ? Number(overview.total_customers).toLocaleString("en-PK") : "—", icon: "users" },
    { label: "AI Stylist Uses", value: "Available in AI history", icon: "sparkles" },
  ];

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Analytics"
      />

      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Analytics"
          subtitle="Track your store performance, sales, customers, and AI features."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {loadError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              Analytics could not be loaded: {loadError}
            </p>
          )}
          <section
            className="grid grid-cols-2 gap-3 xl:grid-cols-4"
            aria-label="Analytics summary"
          >
            {analyticsSummaryCards.map(({ label, value, icon }) => {
              const Icon = summaryIcons[icon];
              return (
                <article
                  key={label}
                  className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4 shadow-[0_3px_10px_rgba(73,45,20,.035)]"
                >
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[#704316]">
                    <Icon size={25} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-extrabold text-[#604f40]">
                      {label}
                    </p>
                    <p className="mt-1 flex flex-wrap items-end gap-2 text-[20px] font-extrabold leading-none text-[#241a11] sm:text-[22px]">
                      {value}
                    </p>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="mt-4 flex items-start justify-between gap-3">
            <div className="flex max-w-full gap-2 overflow-x-auto pb-1">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  aria-pressed={activeTab === tab}
                  className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-[9px] px-4 text-[11px] font-extrabold sm:text-[12px] ${
                    activeTab === tab
                      ? "bg-[linear-gradient(90deg,#b88531,#704316)] text-white"
                      : "border border-[#eee5d7] bg-[#fffaf4] text-[#604f40]"
                  }`}
                >
                  {tab === "Overview" && <BarChart3 size={17} aria-hidden="true" />}
                  {tab === "Sales Analytics" && <TrendingUp size={17} aria-hidden="true" />}
                  {tab === "Customer Analytics" && <Users size={17} aria-hidden="true" />}
                  {tab === "AI Stylist Analytics" && <Sparkles size={17} aria-hidden="true" />}
                  {tab === "Product Performance" && <Box size={17} aria-hidden="true" />}
                  {tab}
                </button>
              ))}
            </div>

            <div className="relative hidden shrink-0 sm:block">
              <button
                type="button"
                onClick={() => setRangeOpen((open) => !open)}
                aria-expanded={rangeOpen}
                className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[11px] font-bold text-[#302319]"
              >
                <CalendarDays size={16} aria-hidden="true" />
                {dateRange}
                <ChevronDown size={14} aria-hidden="true" />
              </button>
              {rangeOpen && (
                <div className="absolute right-0 top-full z-30 mt-1 w-[210px] rounded-[10px] border border-[#eadbc7] bg-white p-1 shadow-lg">
                  {[
                    "Nov 1, 2026 – Nov 30, 2026",
                    "Oct 1, 2026 – Oct 31, 2026",
                    "Sep 1, 2026 – Sep 30, 2026",
                  ].map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setDateRange(option);
                        setRangeOpen(false);
                      }}
                      className="block w-full rounded-md px-3 py-2 text-left text-[11px] font-bold text-[#302319] hover:bg-[#f7eadb]"
                    >
                      {option}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>

          {activeTab === "Overview" ? (
            <>
              <section className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(520px,1.5fr)_minmax(350px,.78fr)]">
                <SalesOverviewChart
                  sales={sales}
                  dateRange={dateRange}
                  rangeOpen={rangeOpen}
                  onToggleRange={() => setRangeOpen((open) => !open)}
                  onSelectRange={(range) => {
                    setDateRange(range);
                    setRangeOpen(false);
                  }}
                />
                <OrdersStatusChart overview={overview} />
              </section>

              <section className="mt-4 grid min-w-0 gap-4 lg:grid-cols-3">
                <TopSellingProductsCard products={products} />
                <CustomersGrowthCard totalCustomers={overview?.total_customers || 0} />
                <AIStylistPerformanceCard />
              </section>

              <KeyInsightsCard />
            </>
          ) : activeTab === "Sales Analytics" ? (
            <section className="mt-4 grid min-w-0 gap-4 xl:grid-cols-[minmax(520px,1.5fr)_minmax(350px,.78fr)]">
              <SalesOverviewChart
                sales={sales}
                dateRange={dateRange}
                rangeOpen={rangeOpen}
                onToggleRange={() => setRangeOpen((open) => !open)}
                onSelectRange={(range) => {
                  setDateRange(range);
                  setRangeOpen(false);
                }}
              />
              <OrdersStatusChart overview={overview} />
            </section>
          ) : activeTab === "Customer Analytics" ? (
            <section className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(300px,.8fr)_minmax(520px,1.2fr)]">
              <CustomersGrowthCard totalCustomers={overview?.total_customers || 0} />
              <section className="grid min-h-[230px] content-center rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5">
                <p className="text-[11px] font-extrabold text-[#604f40]">Customer Summary</p>
                <p className="mt-2 text-[28px] font-extrabold text-[#241a11]">{Number(overview?.total_customers || 0).toLocaleString("en-PK")} customers</p>
              </section>
            </section>
          ) : activeTab === "AI Stylist Analytics" ? (
            <section className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(300px,.8fr)_minmax(520px,1.2fr)]">
              <AIStylistPerformanceCard />
              <section className="grid min-h-[230px] content-center rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5">
                <p className="text-[11px] font-extrabold text-[#604f40]">AI Stylist Usage</p>
                <p className="mt-2 text-[28px] font-extrabold text-[#241a11]">No unsupported accuracy estimate</p>
              </section>
            </section>
          ) : (
            <section className="mt-4 max-w-[520px]">
            </section>
          )}
        </div>
      </main>
    </div>
  );
}

export default AdminAnalyticsPage;
