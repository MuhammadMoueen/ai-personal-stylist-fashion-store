import { useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Edit3,
  Link2,
  Plus,
  Ruler,
  Search,
  Settings,
  Trash2,
  Unlink,
  X,
} from "lucide-react";
import AdminSidebar from "../../components/admin/AdminSidebar.jsx";
import AdminHeader from "../../components/admin/AdminHeader.jsx";
import SizeChartModal from "../../components/admin/size-data/SizeChartModal.jsx";
import { apiRequest } from "../../lib/apiClient.js";

const sizeChartCategories = ["Men", "Women", "Kids", "Unisex", "Footwear", "Accessories"];

const tabs = ["Size Charts", "Measurement Rules", "Size Mapping", "Recommendation Logs"];

function chartStorefrontData(chart, existingData = {}) {
  if (!chart) {
    const next = { ...existingData };
    delete next.size_chart;
    return next;
  }
  const sizes = {};
  chart.rows.forEach((row) => {
    const dimensions = {};
    chart.fields.forEach((field, index) => {
      const [minimum, maximum] = String(row[index + 1]).split("–").map((part) => part.trim());
      dimensions[field.toLowerCase()] = {
        min: Number(minimum),
        max: Number(maximum || minimum),
      };
    });
    sizes[row[0]] = dimensions;
  });
  return {
    ...existingData,
    size_chart: {
      unit: chart.unit === "INCHES" ? "in" : "cm",
      sizes,
    },
  };
}

function AdminSizeDataPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("Size Charts");
  const [charts, setCharts] = useState([]);
  const [selectedChartId, setSelectedChartId] = useState("");
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("All Categories");
  const [genderFilter, setGenderFilter] = useState("All Genders");
  const [search, setSearch] = useState("");
  const [chartModalOpen, setChartModalOpen] = useState(false);
  const [editingChart, setEditingChart] = useState(null);
  const [rules, setRules] = useState([]);
  const [ruleModalOpen, setRuleModalOpen] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [ruleDraft, setRuleDraft] = useState({
    name: "",
    instruction: "",
    unit: "CM",
    enabled: true,
  });
  const [mappings, setMappings] = useState([]);
  const [mappingSearch, setMappingSearch] = useState("");
  const [logSearch, setLogSearch] = useState("");
  const [mappingDraft, setMappingDraft] = useState("");
  const [mappingProductId, setMappingProductId] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const loadProducts = async () => {
      try {
        const page = await apiRequest("/products/?page_size=100", { signal: controller.signal });
        const products = Array.isArray(page) ? page : page.results || [];
        const loadedCharts = [];
        const loadedMappings = products.map((product) => {
          const chart = product.storefront_data?.size_chart;
          const chartId = chart ? `product-${product.slug}` : "";
          if (chart && typeof chart.sizes === "object") {
            const sizes = Object.entries(chart.sizes);
            const fields = sizes.length
              ? Object.keys(sizes[0][1]).filter((field) => field !== "id")
              : [];
            loadedCharts.push({
              id: chartId,
              slug: product.slug,
              name: `${product.name} Size Chart`,
              category: product.category?.name || "Unisex",
              gender: product.category?.name || "Unisex",
              unit: String(chart.unit || "cm").toUpperCase(),
              updated: product.updated_at?.slice(0, 10) || "",
              fields: fields.map((field) => field[0].toUpperCase() + field.slice(1)),
              rows: sizes.map(([size, dimensions]) => [
                size,
                ...fields.map((field) => {
                  const bounds = dimensions[field];
                  if (!bounds) return "";
                  return `${bounds.min ?? ""} – ${bounds.max ?? ""}`;
                }),
              ]),
              storefrontData: product.storefront_data,
            });
          }
          return {
            id: `mapping-${product.id}`,
            productId: product.slug,
            productName: product.name,
            sku: product.sku,
            category: product.category?.name || "Uncategorized",
            image: product.images?.[0]?.image || "",
            chartId,
            storefrontData: product.storefront_data || {},
          };
        });
        if (!controller.signal.aborted) {
          setCharts(loadedCharts);
          setMappings(loadedMappings);
          setSelectedChartId(loadedCharts[0]?.id || "");
          setLoadError("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setLoadError(error.message);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    loadProducts();
    return () => controller.abort();
  }, []);

  const selectedChart =
    charts.find((chart) => chart.id === selectedChartId) ?? charts[0];

  const categoryCounts = useMemo(
    () =>
      sizeChartCategories.reduce((counts, category) => {
        counts[category] = charts.filter(
          (chart) => chart.category === category,
        ).length;
        return counts;
      }, {}),
    [charts],
  );

  const openAddChart = () => {
    setLoadError("Add a product size chart by editing the selected product chart. No chart is stored unless a product is selected.");
  };

  const openEditChart = () => {
    if (!selectedChart) return;
    setEditingChart(selectedChart);
    setChartModalOpen(true);
  };

  const saveChart = async (values) => {
    if (editingChart) {
      try {
        const unit = values.unit === "Inches" ? "in" : "cm";
        const sizes = {};
        values.rows.forEach((row) => {
          const dimensions = {};
          values.fields.forEach((field, index) => {
            const [minimum, maximum] = String(row[index + 1]).split("–").map((part) => part.trim());
            dimensions[field.toLowerCase()] = {
              min: Number(minimum),
              max: Number(maximum || minimum),
            };
          });
          sizes[row[0]] = dimensions;
        });
        const storefrontData = {
          ...(editingChart.storefrontData || {}),
          size_chart: { unit, sizes },
        };
        await apiRequest(`/products/${encodeURIComponent(editingChart.slug)}/`, {
          method: "PATCH",
          body: { storefront_data: storefrontData },
        });
        setCharts((current) =>
          current.map((chart) =>
            chart.id === editingChart.id
              ? { ...chart, ...values, unit: unit.toUpperCase(), updated: new Date().toISOString().slice(0, 10), storefrontData }
              : chart,
          ),
        );
        setLoadError("");
      } catch (error) {
        setLoadError(error.message || "Size chart could not be saved.");
        return;
      }
    }
    setChartModalOpen(false);
    setEditingChart(null);
  };

  const deleteChart = async () => {
    if (!selectedChart) return;
    if (!window.confirm(`Delete ${selectedChart.name}?`)) return;

    try {
      const storefrontData = { ...(selectedChart.storefrontData || {}) };
      delete storefrontData.size_chart;
      await apiRequest(`/products/${encodeURIComponent(selectedChart.slug)}/`, {
        method: "PATCH",
        body: { storefront_data: storefrontData },
      });
      setCharts((current) => {
        const remaining = current.filter((chart) => chart.id !== selectedChart.id);
        setMappings((currentMappings) =>
          currentMappings.map((mapping) =>
            mapping.chartId === selectedChart.id ? { ...mapping, chartId: "" } : mapping,
          ),
        );
        setSelectedChartId(remaining[0]?.id ?? "");
        return remaining;
      });
    } catch (error) {
      setLoadError(error.message || "Size chart could not be deleted.");
    }
  };

  const openAddRule = () => {
    setEditingRule(null);
    setRuleDraft({
      name: "",
      instruction: "",
      unit: "CM",
      enabled: true,
    });
    setRuleModalOpen(true);
  };

  const openEditRule = (rule) => {
    setEditingRule(rule);
    setRuleDraft({ ...rule });
    setRuleModalOpen(true);
  };

  const saveRule = (event) => {
    event.preventDefault();
    if (!ruleDraft.name.trim() || !ruleDraft.instruction.trim()) return;

    if (editingRule) {
      setRules((current) =>
        current.map((rule) =>
          rule.id === editingRule.id
            ? { ...ruleDraft, id: editingRule.id, name: ruleDraft.name.trim(), instruction: ruleDraft.instruction.trim() }
            : rule,
        ),
      );
    } else {
      setRules((current) => [
        ...current,
        {
          ...ruleDraft,
          id: `rule-${Date.now()}`,
          name: ruleDraft.name.trim(),
          instruction: ruleDraft.instruction.trim(),
        },
      ]);
    }
    setRuleModalOpen(false);
  };

  const deleteRule = (rule) => {
    if (!window.confirm(`Delete ${rule.name} measurement rule?`)) return;
    setRules((current) => current.filter((item) => item.id !== rule.id));
  };

  const addMapping = async (event) => {
    event.preventDefault();
    if (!mappingProductId || !mappingDraft) return;
    const mapping = mappings.find((item) => item.id === mappingProductId);
    const chart = charts.find((item) => item.id === mappingDraft);
    if (
      !mapping ||
      !chart ||
      (chart.category !== "Unisex" &&
        chart.category !== "Accessories" &&
        chart.category !== mapping.category)
    ) {
      return;
    }
    try {
      await apiRequest(`/products/${encodeURIComponent(mapping.productId)}/`, {
        method: "PATCH",
        body: { storefront_data: chartStorefrontData(chart, mapping.storefrontData || {}) },
      });
      setMappings((current) =>
        current.map((item) =>
          item.id === mappingProductId
            ? { ...item, chartId: mappingDraft }
            : item,
        ),
      );
      setLoadError("");
    } catch (error) {
      setLoadError(error.message || "Size chart mapping could not be saved.");
    }
    setMappingProductId("");
    setMappingDraft("");
  };

  const visibleMappings = mappings.filter((mapping) => {
    const query = mappingSearch.trim().toLowerCase();
    return (
      !query ||
      mapping.productName.toLowerCase().includes(query) ||
      mapping.sku.toLowerCase().includes(query)
    );
  });

  const visibleLogs = [];

  const summaryCards = [
    ["Total Size Charts", String(charts.length), "T", ""],
    ["Product Mappings", String(mappings.filter((mapping) => mapping.chartId).length), "L", ""],
    ["Size Products", String(mappings.length), "U", ""],
    ["Recommendation Service", "Deterministic", "A", ""],
  ];

  return (
    <div className="grid h-screen w-full grid-cols-1 overflow-hidden bg-[#f9f3eb] text-[#241a11] lg:grid-cols-[var(--admin-sidebar-width,224px)_minmax(0,1fr)]">
      <AdminSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activeItem="Size Data"
      />
      <main className="min-w-0 flex-1 overflow-y-auto overscroll-contain lg:col-start-2">
        <AdminHeader
          onOpenSidebar={() => setSidebarOpen(true)}
          title="Size Data"
          subtitle="Manage size charts, measurements, and size recommendations."
          showWelcome={false}
        />

        <div className="mx-auto w-full max-w-[1600px] px-4 py-5 sm:px-6 lg:px-7" style={{ zoom: "var(--admin-content-zoom, 1)" }}>
          {loadError && (
            <p role="alert" className="mb-4 rounded-[10px] border border-[#dfb3a6] bg-[#f8e8df] px-4 py-3 text-[12px] font-bold text-[#8a3d2e]">
              {loadError}
            </p>
          )}
          {isLoading && (
            <p role="status" className="mb-4 text-[12px] font-bold text-[#604f40]">Loading product size data...</p>
          )}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {summaryCards.map(([label, value, iconText, change]) => (
              <article key={label} className="flex min-h-[84px] items-center gap-3 rounded-[15px] border border-[#eee5d7] bg-[#fffaf4] px-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fff0d6] text-[18px] font-extrabold text-[#704316]">
                  {iconText}
                </span>
                <div>
                  <p className="text-[11px] font-extrabold text-[#604f40]">{label}</p>
                  <p className="mt-1 flex items-end gap-2 text-[22px] font-extrabold leading-none text-[#241a11]">
                    {value}
                    {change && <span className="pb-[2px] text-[10px] text-[#279c58]">↑ {change}</span>}
                  </p>
                </div>
              </article>
            ))}
          </div>

          <div className="mt-4 flex gap-2 overflow-x-auto rounded-[12px]">
            {tabs.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[10px] px-4 text-[12px] font-extrabold ${
                  activeTab === tab
                    ? "bg-[#704316] text-white"
                    : "border border-[#eee5d7] bg-[#fffaf4] text-[#604f40]"
                }`}
              >
                {tab === "Size Charts" && <Ruler size={17} />}
                {tab === "Measurement Rules" && <Settings size={17} />}
                {tab === "Size Mapping" && <Link2 size={17} />}
                {tab === "Recommendation Logs" && <BarChart3 size={17} />}
                {tab}
              </button>
            ))}
          </div>

          {activeTab === "Size Charts" && (
            <>
              <section className="mt-4 grid gap-2 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-3 md:grid-cols-[minmax(220px,1fr)_150px_150px_auto]">
                <label className="flex h-[44px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                  <Search size={17} className="text-[#604f40]" aria-hidden="true" />
                  <input
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      const query = event.target.value.trim().toLowerCase();
                      if (!query) return;
                      const match = charts.find(
                        (chart) =>
                          chart.name.toLowerCase().includes(query) ||
                          chart.category.toLowerCase().includes(query),
                      );
                      if (match) setSelectedChartId(match.id);
                    }}
                    placeholder="Search size chart or category..."
                    className="min-w-0 flex-1 bg-transparent text-[12px] outline-none"
                  />
                </label>
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
                >
                  <option>All Categories</option>
                  {sizeChartCategories.map((category) => (
                    <option key={category}>{category}</option>
                  ))}
                </select>
                <select
                  value={genderFilter}
                  onChange={(event) => setGenderFilter(event.target.value)}
                  className="h-[44px] rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[12px] font-bold"
                >
                  <option>All Genders</option>
                  {["Men", "Women", "Kids", "Unisex"].map((gender) => (
                    <option key={gender}>{gender}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={openAddChart}
                  className="flex h-[44px] items-center justify-center gap-2 rounded-[9px] bg-[#704316] px-4 text-[12px] font-extrabold text-white"
                >
                  <Plus size={16} aria-hidden="true" />
                  Add Size Chart
                </button>
              </section>

              <section className="mt-4 grid gap-3 md:grid-cols-[minmax(220px,.65fr)_minmax(520px,1.7fr)]">
                <aside className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4">
                  <h2 className="font-display text-[17px] font-bold text-[#302319]">Size Charts</h2>
                  <div className="mt-3 grid gap-1">
                    {sizeChartCategories.map((category) => (
                      <button
                        key={category}
                        type="button"
                        onClick={() => {
                          setCategoryFilter(category);
                          const firstChart = charts.find(
                            (chart) => chart.category === category,
                          );
                          if (firstChart) setSelectedChartId(firstChart.id);
                        }}
                        className={`flex min-h-11 items-center justify-between rounded-[9px] px-3 text-[12px] font-extrabold ${
                          categoryFilter === category
                            ? "border border-[#eadbc7] bg-[#fff0d8] text-[#704316]"
                            : "text-[#604f40] hover:bg-[#f7eadb]"
                        }`}
                      >
                        {category}
                        <span className="rounded-full border border-[#eadbc7] bg-white px-2 py-1 text-[10px]">
                          {categoryCounts[category]}
                        </span>
                      </button>
                    ))}
                  </div>
                </aside>

                <article className="min-w-0 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4">
                  {selectedChart ? (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex gap-3">
                          <span className="grid h-12 w-12 place-items-center rounded-[12px] bg-[#fff0d6] text-[#704316]">
                            <Ruler size={24} aria-hidden="true" />
                          </span>
                          <div>
                            <h2 className="text-[16px] font-extrabold text-[#302319]">{selectedChart.name}</h2>
                            <p className="mt-1 text-[11px] text-[#604f40]">
                              {selectedChart.category} • {selectedChart.gender} • {selectedChart.unit}
                            </p>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button type="button" onClick={openEditChart} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#eadbc7] px-3 text-[11px] font-extrabold text-[#704316]">
                            <Edit3 size={14} /> Edit Chart
                          </button>
                          <button type="button" onClick={deleteChart} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-[#dfb3a6] px-3 text-[11px] font-extrabold text-[#9b4438]">
                            <Trash2 size={14} /> Delete
                          </button>
                        </div>
                      </div>
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[620px] border-collapse text-left">
                          <thead>
                            <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                              <th className="px-3 py-3">Size</th>
                              {selectedChart.fields.map((field) => (
                                <th key={field} className="px-3 py-3">
                                  {field} ({selectedChart.unit})
                                </th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {selectedChart.rows.map((row, rowIndex) => (
                              <tr key={row[0] || rowIndex} className="border-b border-[#f1e8da] last:border-b-0">
                                {row.map((value, columnIndex) => (
                                  <td key={columnIndex} className={`px-3 py-3 text-[12px] ${columnIndex === 0 ? "font-extrabold" : "font-bold"} text-[#302319]`}>
                                    {value}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                    <div className="py-10 text-center text-sm font-bold text-[#604f40]">No size charts available.</div>
                  )}
                </article>
              </section>

              <section className="mt-4 grid gap-3 lg:grid-cols-3">
                {[
                  ["Size Recommendation Logic", "Uses customer measurements and product size data to suggest a suitable size."],
                  ["Recommendation Confidence", "The API reports confidence and uncertainty based on chart coverage."],
                  ["Mapped Products", `${mappings.filter((mapping) => mapping.chartId).length} products have a product size chart.`],
                ].map(([title, copy]) => (
                  <article key={title} className="rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-4">
                    <h3 className="text-[13px] font-extrabold text-[#302319]">{title}</h3>
                    <p className="mt-2 text-[11px] leading-relaxed text-[#604f40]">{copy}</p>
                  </article>
                ))}
              </section>
            </>
          )}

          {activeTab === "Measurement Rules" && (
            <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-[18px] font-bold text-[#302319]">Measurement Rules</h2>
                <button type="button" onClick={openAddRule} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#704316] px-4 text-[12px] font-extrabold text-white">
                  <Plus size={16} /> Add Rule
                </button>
              </div>
              <div className="mt-4 grid gap-3">
                {rules.map((rule) => (
                  <article key={rule.id} className="grid gap-3 rounded-[12px] border border-[#eee3d5] p-4 md:grid-cols-[180px_minmax(0,1fr)_80px_auto] md:items-center">
                    <p className="text-[13px] font-extrabold text-[#302319]">{rule.name}</p>
                    <p className="text-[12px] leading-relaxed text-[#604f40]">{rule.instruction}</p>
                    <span className="text-[11px] font-extrabold text-[#704316]">{rule.unit}</span>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setRules((current) => current.map((item) => item.id === rule.id ? { ...item, enabled: !item.enabled } : item))} className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${rule.enabled ? "bg-[#ddf3df] text-[#2c7a43]" : "bg-[#eee9e1] text-[#64584b]"}`}>
                        {rule.enabled ? "Enabled" : "Disabled"}
                      </button>
                      <button type="button" onClick={() => openEditRule(rule)} aria-label={`Edit ${rule.name}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#704316]"><Edit3 size={15} /></button>
                      <button type="button" onClick={() => deleteRule(rule)} aria-label={`Delete ${rule.name}`} className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#9b4438]"><Trash2 size={15} /></button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {activeTab === "Size Mapping" && (
            <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <label className="flex h-[44px] max-w-[420px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                  <Search size={17} />
                  <input value={mappingSearch} onChange={(event) => setMappingSearch(event.target.value)} placeholder="Search product or SKU..." className="min-w-0 flex-1 bg-transparent text-[12px] outline-none" />
                </label>
                <div className="flex items-center gap-2">
                  <select value={mappingProductId} onChange={(event) => setMappingProductId(event.target.value)} className="h-10 rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[11px] font-bold">
                    <option value="">Select product</option>
                    {mappings.map((mapping) => (
                      <option key={mapping.id} value={mapping.id}>{mapping.productName}</option>
                    ))}
                  </select>
                  <select value={mappingDraft} onChange={(event) => setMappingDraft(event.target.value)} className="h-10 rounded-[9px] border border-[#eadbc7] bg-white px-3 text-[11px] font-bold">
                    <option value="">Select chart</option>
                    {charts.map((chart) => (
                      <option key={chart.id} value={chart.id}>{chart.name}</option>
                    ))}
                  </select>
                  <button type="button" onClick={addMapping} className="grid h-10 w-10 place-items-center rounded-full bg-[#704316] text-white" aria-label="Assign size chart"><Link2 size={17} /></button>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[760px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">SKU</th>
                      <th className="px-3 py-3">Category</th>
                      <th className="px-3 py-3">Assigned Chart</th>
                      <th className="px-3 py-3">Status</th>
                      <th className="px-3 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleMappings.map((mapping) => (
                      <tr key={mapping.id} className="border-b border-[#f1e8da]">
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <img src={mapping.image} alt="" className="h-11 w-11 rounded-[8px] bg-[#f4eadc] object-contain" />
                            <span className="text-[12px] font-extrabold">{mapping.productName}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-[11px] font-bold">{mapping.sku}</td>
                        <td className="px-3 py-3 text-[11px] font-bold">{mapping.category}</td>
                        <td className="px-3 py-3">
                          <select
                            value={mapping.chartId}
                            onChange={async (event) => {
                              const chart = charts.find(
                                (item) => item.id === event.target.value,
                              );
                              if (
                                chart &&
                                chart.category !== "Unisex" &&
                                chart.category !== "Accessories" &&
                                chart.category !== mapping.category
                              ) {
                                return;
                              }
                              try {
                                await apiRequest(`/products/${encodeURIComponent(mapping.productId)}/`, {
                                  method: "PATCH",
                                  body: {
                                    storefront_data: chartStorefrontData(
                                      chart,
                                      mapping.storefrontData || {},
                                    ),
                                  },
                                });
                                setMappings((current) =>
                                  current.map((item) =>
                                    item.id === mapping.id
                                      ? { ...item, chartId: event.target.value }
                                      : item,
                                  ),
                                );
                                setLoadError("");
                              } catch (error) {
                                setLoadError(error.message || "Size chart mapping could not be saved.");
                              }
                            }}
                            className="h-9 max-w-[220px] rounded-[8px] border border-[#eadbc7] bg-white px-2 text-[11px]"
                          >
                            <option value="">Unmapped</option>
                            {charts.map((chart) => (
                              <option key={chart.id} value={chart.id}>{chart.name}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${mapping.chartId ? "bg-[#ddf3df] text-[#2c7a43]" : "bg-[#eee9e1] text-[#64584b]"}`}>
                            {mapping.chartId ? "Mapped" : "Unmapped"}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-right">
                          <button type="button" onClick={async () => {
                            try {
                              await apiRequest(`/products/${encodeURIComponent(mapping.productId)}/`, {
                                method: "PATCH",
                                body: { storefront_data: chartStorefrontData(null, mapping.storefrontData || {}) },
                              });
                              setMappings((current) => current.map((item) =>
                                item.id === mapping.id ? { ...item, chartId: "" } : item,
                              ));
                              setLoadError("");
                            } catch (error) {
                              setLoadError(error.message || "Size chart mapping could not be removed.");
                            }
                          }} aria-label={`Remove mapping for ${mapping.productName}`} className="inline-grid h-9 w-9 place-items-center rounded-full border border-[#eadbc7] text-[#9b4438]">
                            <Unlink size={15} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeTab === "Recommendation Logs" && (
            <section className="mt-4 rounded-[16px] border border-[#eee5d7] bg-[#fffaf4] p-5">
              <label className="flex h-[44px] max-w-[420px] items-center gap-2 rounded-[9px] border border-[#eadbc7] bg-white px-3">
                <Search size={17} />
                <input value={logSearch} onChange={(event) => setLogSearch(event.target.value)} placeholder="Search recommendation logs..." className="min-w-0 flex-1 bg-transparent text-[12px] outline-none" />
              </label>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-[#eee5d7] text-[11px] font-extrabold text-[#604f40]">
                      <th className="px-3 py-3">Customer</th>
                      <th className="px-3 py-3">Product</th>
                      <th className="px-3 py-3">Recommended Size</th>
                      <th className="px-3 py-3">Date</th>
                      <th className="px-3 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleLogs.map((log) => (
                      <tr key={log.id} className="border-b border-[#f1e8da]">
                        <td className="px-3 py-3 text-[12px] font-extrabold">{log.customer}</td>
                        <td className="px-3 py-3 text-[12px] font-bold">{log.product}</td>
                        <td className="px-3 py-3 text-[12px] font-extrabold">{log.size}</td>
                        <td className="px-3 py-3 text-[11px] font-bold">{log.date}</td>
                        <td className="px-3 py-3">
                          <span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${log.status === "Recommended" ? "bg-[#ddf3df] text-[#2c7a43]" : "bg-[#fff0c9] text-[#986619]"}`}>{log.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      </main>

      {ruleModalOpen && (
        <div className="fixed inset-0 z-[120] grid place-items-center bg-[rgba(31,20,12,.58)] p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) setRuleModalOpen(false); }}>
          <form onSubmit={saveRule} className="w-full max-w-[520px] rounded-[20px] border border-[#eadbc8] bg-[#fffaf6] p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-[22px] font-bold">{editingRule ? "Edit Measurement Rule" : "Add Measurement Rule"}</h2>
              <button type="button" onClick={() => setRuleModalOpen(false)} aria-label="Close rule form" className="grid h-9 w-9 place-items-center rounded-full border border-[#eadbc8]"><X size={18} /></button>
            </div>
            <div className="mt-4 grid gap-3">
              <label className="text-[12px] font-extrabold">Measurement Name
                <input value={ruleDraft.name} onChange={(event) => setRuleDraft((current) => ({ ...current, name: event.target.value }))} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] px-3" />
              </label>
              <label className="text-[12px] font-extrabold">Instruction
                <textarea value={ruleDraft.instruction} onChange={(event) => setRuleDraft((current) => ({ ...current, instruction: event.target.value }))} className="mt-1 min-h-24 w-full rounded-[10px] border border-[#e5d5c1] px-3 py-2" />
              </label>
              <label className="text-[12px] font-extrabold">Unit
                <select value={ruleDraft.unit} onChange={(event) => setRuleDraft((current) => ({ ...current, unit: event.target.value }))} className="mt-1 h-11 w-full rounded-[10px] border border-[#e5d5c1] bg-white px-3">
                  <option>CM</option><option>Inches</option>
                </select>
              </label>
              <label className="flex items-center gap-2 text-[12px] font-bold">
                <input type="checkbox" checked={ruleDraft.enabled} onChange={(event) => setRuleDraft((current) => ({ ...current, enabled: event.target.checked }))} />
                Rule enabled
              </label>
            </div>
            <button type="submit" className="mt-5 min-h-12 w-full rounded-full bg-[#704316] text-[13px] font-extrabold text-white">{editingRule ? "Save Rule" : "Add Rule"}</button>
          </form>
        </div>
      )}

      <SizeChartModal
        key={editingChart?.id ?? "add-size-chart"}
        open={chartModalOpen}
        chart={editingChart}
        onClose={() => {
          setChartModalOpen(false);
          setEditingChart(null);
        }}
        onSave={saveChart}
      />
    </div>
  );
}

export default AdminSizeDataPage;
